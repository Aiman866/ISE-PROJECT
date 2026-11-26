// Pagination for ranked search results (S21, HD-39). The full list is ranked first, so the
// order across pages is exactly the ranked order; only one page is returned.
const errors = require('./errors');

// `page` comes from the query string: missing → 1; not a whole number ≥ 1 → 400;
// beyond the last page → the last page (e.g. after results shrank).
function paginate(items, rawPage, pageSize) {
  let number = 1;
  if (rawPage !== undefined && rawPage !== '') {
    number = Number(rawPage);
    if (!Number.isInteger(number) || number < 1) throw errors.badRequest('Page must be a whole number from 1.', { field: 'page' });
  }
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  number = Math.min(number, totalPages);
  return {
    items: items.slice((number - 1) * pageSize, number * pageSize),
    page: { number, size: pageSize, total, totalPages },
  };
}

module.exports = { paginate };
