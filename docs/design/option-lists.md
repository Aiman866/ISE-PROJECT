# Fixed Option Lists (Stage 3 supporting artefact)

**Status:** Proposed by AI on 23 Nov 2026 (context review item B3); team pre-approved ("do like this"). Values go into central configuration (ASR-11, AGENTS §11). Changing a list = config change + note in `evidence/adr-and-context-changes/context-change-log.md`.
**Basis:** PRD A-06 (matching fields are choices from fixed lists); BR-20 similarity rules apply to whichever lists are used. Values used in PRD Appendix A are included so the worked examples can be reproduced exactly.

## Universities and allowed email endings (FR-01, BR-01)
Allowed endings are **runtime data** edited by the admin (FR-15); these are the initial seed values. An email matches if its domain equals the ending or ends with `.` + ending.

| University | Initial allowed endings |
|---|---|
| COMSATS (Islamabad) | `comsats.edu.pk`, `isbstudent.comsats.edu.pk` |
| FAST (Islamabad) | `nu.edu.pk`, `isb.nu.edu.pk` |
| NUST (Islamabad) | `nust.edu.pk`, `seecs.edu.pk`, `student.nust.edu.pk` |

The university is derived from the matched ending and is then a fixed profile field (BR-02).

**Development seed only (HD-23):** `gmail.com` is also added (mapped to FAST) so team members can test registration with their own Gmail inboxes. It is runtime data and is **not** seeded in the demo database; for the demo, real university inboxes are used, and the admin may add an ending live to show AC-FR15-2.

## Gender (BR-14) — context review B1
Female, Male

## Degree programmes (study partner: exact match)
BSCS, BSSE, BSAI, BSDS, BS Cyber Security, BSIT, BSEE, BS Computer Engineering, BBA, BS Accounting & Finance, BS Mathematics, BS Physics

## Semester
Whole number 1–8 (context review B4). Similarity per BR-20: same = 1, differ by 1 = 0.5, otherwise 0.

## Interests (friend: overlap ÷ union)
Coding, Cricket, Football, Music, Hiking, Art, Gaming, Reading, Movies, Photography, Cooking, Travel, Fitness, Debating, Volunteering, Design

## Availability slots (friend & study partner: overlap ÷ union)
7 days × 3 parts of day = 21 slots, written `Mon-M`, `Mon-A`, `Mon-E` … `Sun-E` (M = morning, A = afternoon, E = evening). Appendix A uses M and E only.

## Study habits (study partner: exact match)
Group study, Solo study, Pair study, Online study

## Areas — preferred location, Room Listing location, ride start/destination
H-12, H-11, H-9, H-8, G-13, G-11, G-10, G-9, I-8, I-9, I-10, F-10, F-11, E-11, Park Road / Chak Shahzad, Bahria Town, DHA, PWD, Saddar (Rawalpindi), Islamabad Airport

Ride start points and destinations use this same list so the destination filter (FR-09, AC-FR09-1) is an exact match rather than fuzzy text.

## Roommate fields
| Field | Values | BR-20 similarity |
|---|---|---|
| Budget | PKR 1,000–200,000 per month (whole rupees) | lower ÷ higher |
| Preferred location | one Area (above) | same = 1 else 0 |
| Cleanliness | 1 (relaxed) – 5 (very tidy) | 1 − diff ÷ 4 |
| Sleep habits | Early, Flexible, Late | same 1; adjacent 0.5; Early–Late 0 |
| Smoking | Yes, No | same 1 else 0 |

## Input limits (context review B4)
| Input | Rule |
|---|---|
| Name | 2–60 characters |
| Password | at least 8 characters |
| Contact number | Pakistani mobile, 11 digits starting `03` |
| Rent share (Room Listing) | PKR 1,000–200,000 |
| Places available | 1–10 |
| Seats offered | 1–6 (never below accepted seats, BR-18) |
| Shared Expense total | PKR 1–1,000,000, whole rupees |
| Report reason | 10–500 characters |
