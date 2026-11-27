// Matching use cases (FR-03). Level 2: uses the Profiles interface and the Contact Visibility
// policy only. Owns no data; scores are computed on request and never stored (ADR-005).
const { badRequest, conflict } = require('../../shared/errors');
const { DEGREES } = require('../../config/optionLists');
const { rankCandidates, explainScore, scorePair } = require('./engine/scoring');
const { bestFit } = require('./engine/bestFit');
const { compare } = require('./engine/rational');
const { paginate } = require('../../shared/pagination');

const CATEGORY_LABELS = { friend: 'friend', studyPartner: 'study partner', roommate: 'roommate' };

const intersection = (a = [], b = []) => a.filter((item) => b.includes(item));

function createMatchingService({ config, profiles, policy }) {
  const { matching, profile: limits } = config;

  // BR-14: optional same-gender limit, only where the category allows it.
  function parseSameGender(value, category) {
    if (value === undefined || value === '' || value === 'false') return false;
    if (value !== 'true') {
      throw badRequest('Same-gender limit must be true or false.', { field: 'sameGender' });
    }
    if (!matching.sameGenderCategories.includes(category)) {
      throw badRequest('The same-gender limit applies only to roommate matching.', { field: 'sameGender' });
    }
    return true;
  }

  // PRD D-22: optional name search; a filter like degree/semester, never part of scoring.
  function parseNameQuery(value) {
    if (value === undefined) return null;
    const text = String(value).trim();
    if (text === '') return null;
    if (text.length > matching.searchMaxLength) {
      throw badRequest(`Search text must be at most ${matching.searchMaxLength} characters.`, { field: 'q' });
    }
    return text;
  }

  function parseQuery({ category, degree, semester, sameGender, q }) {
    if (!matching.enabledCategories.includes(category)) {
      throw badRequest('Choose a match category.', { field: 'category' });
    }
    if (degree && !DEGREES.includes(degree)) {
      throw badRequest('Degree is not a valid choice.', { field: 'degree' });
    }
    let semesterNumber = null;
    if (semester !== undefined && semester !== '') {
      semesterNumber = Number(semester);
      if (!Number.isInteger(semesterNumber) || semesterNumber < limits.semesterMin || semesterNumber > limits.semesterMax) {
        throw badRequest(`Semester must be from ${limits.semesterMin} to ${limits.semesterMax}.`, { field: 'semester' });
      }
    }
    return {
      category,
      degree: degree || null,
      semester: semesterNumber,
      sameGender: parseSameGender(sameGender, category),
      nameQuery: parseNameQuery(q),
    };
  }

  // S24: the engine explains the score; Profiles supplies the field names.
  const breakdown = (fields, score) => explainScore(fields, score).map((b) => ({ ...b, label: profiles.fieldLabels[b.field] }));

  async function findMatches(user, rawQuery) {
    const { category, degree, semester, sameGender, nameQuery } = parseQuery(rawQuery);

    // BR-21.1: a searcher who has not filled in the category's fields gets no results.
    const searcher = await profiles.getProfileForMatching(user.id);
    if (!searcher) {
      throw conflict('Create your profile to see matches.', { missingFields: ['Profile'] });
    }
    const missing = profiles.missingFields(searcher, category);
    if (missing.length > 0) {
      throw conflict(`Complete your profile to see ${CATEGORY_LABELS[category]} matches.`, {
        missingFields: missing,
      });
    }

    // One query for candidates (complete for the category, filters and same-gender limit applied
    // before scoring — they never change a score), then the policy's bulk filter, then the engine.
    const candidates = await profiles.findMatchCandidates({
      excludeUserId: user.id,
      category,
      degree,
      semester,
      gender: sameGender ? searcher.gender : null,
      nameQuery,
    });
    const visibleIds = new Set(await policy.filterVisible(user.id, candidates.map((c) => c.userId)));
    const visible = candidates.filter((c) => visibleIds.has(c.userId));

    // Rank everyone first, then return one page (S21), so page order is the ranked order.
    const { items: ranked, page } = paginate(
      rankCandidates(matching.categories[category], searcher, visible, matching),
      rawQuery.page,
      config.pagination.pageSize,
    );

    return {
      category,
      page,
      results: ranked.map(({ candidate, score }) => ({
        userId: candidate.userId,
        name: candidate.name,
        university: candidate.university,
        degree: candidate.degree,
        semester: candidate.semester,
        photoUrl: candidate.photoUrl,
        score: score.display,
        breakdown: breakdown(matching.categories[category], score), // S24, PRD D-26
        shared: {
          interests: intersection(searcher.interests, candidate.interests),
          availability: intersection(searcher.availability, candidate.availability),
        },
        // Roommate details help decide; gender is used only for the filter and never returned.
        ...(category === 'roommate' && { roommate: candidate.roommate }),
      })),
      sameGender,
    };
  }

  // FR-06 / BR-21.3 / BR-22: order Room Listing owners for a seeker with the same engine as
  // roommate matching. Listers with a score come first in BR-22 order; listers without one
  // (seeker or lister lacks roommate fields) follow with score null, in the order given.
  // `listers` are match profiles (from Profiles); returns [{ userId, score }].
  // `fit` (S34, PRD D-35): optional { facts: Map(userId → { rent, daysToMoveIn }), budget, sort }.
  // Rooms supplies the listing facts; the formula, its weights and the order live here (engine).
  // Best fit is computed for every scored listing; the order changes only when sort = 'bestFit'
  // (ties keep the BR-22 order). Unscored listings stay last either way (BR-21.3).
  async function rankListers(seekerId, listers, fit = null) {
    const seeker = await profiles.getProfileForMatching(seekerId);
    const seekerComplete = Boolean(seeker) && profiles.missingFields(seeker, 'roommate').length === 0;
    const scorable = seekerComplete ? listers.filter((l) => profiles.missingFields(l, 'roommate').length === 0) : [];
    const scorableIds = new Set(scorable.map((l) => l.userId));

    const budget = fit?.budget ?? seeker?.roommate?.budget ?? null; // search budget, else the seeker's own
    let ranked = rankCandidates(matching.categories.roommate, seeker, scorable, matching).map(({ candidate, score }) => {
      const facts = fit?.facts?.get(candidate.userId);
      return {
        userId: candidate.userId,
        score: score.display,
        breakdown: breakdown(matching.categories.roommate, score), // S24, PRD D-26
        ...(facts && { bestFit: bestFit({ scoreExact: score.exact, rent: facts.rent, budget, daysToMoveIn: facts.daysToMoveIn }, matching.bestFit) }),
      };
    });
    if (fit?.sort === 'bestFit') {
      ranked = ranked.map((r, i) => ({ r, i })).sort((a, b) => compare(b.r.bestFit.exact, a.r.bestFit.exact) || a.i - b.i).map(({ r }) => r);
    }
    ranked = ranked.map(({ bestFit: bf, ...r }) => (bf ? { ...r, bestFit: { score: bf.display, parts: bf.parts } } : r));
    const unscored = listers.filter((l) => !scorableIds.has(l.userId)).map((l) => ({ userId: l.userId, score: null }));
    return { seekerComplete, ranked: [...ranked, ...unscored] };
  }

  // S35 (PRD D-36, HD-44 Q6): suggested roommate trios — the searcher plus two candidates.
  // A trio's score is its LOWEST pair score (every pair must get on). Uses the searcher's top
  // roommate matches (same filters as roommate search, BR-21, BR-14, blocks), scores the pairs
  // between them with the same engine, and drops pairs who cannot see each other (blocks).
  async function findGroups(user, rawQuery) {
    const sameGender = parseSameGender(rawQuery.sameGender, 'roommate');
    const searcher = await profiles.getProfileForMatching(user.id);
    if (!searcher) throw conflict('Create your profile to see matches.', { missingFields: ['Profile'] });
    const missing = profiles.missingFields(searcher, 'roommate');
    if (missing.length > 0) throw conflict('Complete your profile to see roommate matches.', { missingFields: missing });

    const fields = matching.categories.roommate;
    const candidates = await profiles.findMatchCandidates({
      excludeUserId: user.id,
      category: 'roommate',
      gender: sameGender ? searcher.gender : null,
    });
    const visibleIds = new Set(await policy.filterVisible(user.id, candidates.map((c) => c.userId)));
    const top = rankCandidates(fields, searcher, candidates.filter((c) => visibleIds.has(c.userId)), matching).slice(0, matching.groups.candidates);

    // Which top candidates may see each other (blocks in either direction hide both, BR-05).
    const ids = top.map((t) => t.candidate.userId);
    const canSee = new Map(await Promise.all(ids.map(async (id) => [id, new Set(await policy.filterVisible(id, ids.filter((o) => o !== id)))])));

    const groups = [];
    for (let i = 0; i < top.length; i += 1) {
      for (let j = i + 1; j < top.length; j += 1) {
        const a = top[i];
        const b = top[j];
        if (!canSee.get(a.candidate.userId).has(b.candidate.userId)) continue;
        const between = scorePair(fields, a.candidate, b.candidate, matching);
        const pairs = [a.score, b.score, between];
        const lowest = pairs.reduce((lo, s) => (compare(s.exact, lo.exact) < 0 ? s : lo));
        groups.push({ a, b, between, lowest, total: pairs.reduce((sum, s) => sum + s.display, 0) });
      }
    }
    // Highest lowest-pair score first; then the higher total; then the searcher's own match order.
    groups.sort((x, y) => compare(y.lowest.exact, x.lowest.exact) || y.total - x.total);

    const person = (c) => ({ userId: c.userId, name: c.name, university: c.university, degree: c.degree, semester: c.semester, photoUrl: c.photoUrl });
    return {
      groups: groups.slice(0, matching.groups.shown).map((g) => ({
        score: g.lowest.display,
        members: [person(g.a.candidate), person(g.b.candidate)],
        pairs: [
          { between: ['you', g.a.candidate.userId], score: g.a.score.display },
          { between: ['you', g.b.candidate.userId], score: g.b.score.display },
          { between: [g.a.candidate.userId, g.b.candidate.userId], score: g.between.display },
        ],
      })),
      sameGender,
    };
  }

  return { findMatches, rankListers, findGroups };
}

module.exports = { createMatchingService };
