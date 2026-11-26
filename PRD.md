# PRD.md

## 1. Document Information

| Field | Details |
|---|---|
| Product Name | Verified Student Platform for Compatibility Matching and Student-Life Services |
| Version | 1.9 (D4: team decisions up to HD-44 applied; wave 2 entries D-25 onwards are added slice by slice; see Revision History and Appendix D) |
| Date | 25 November 2026 (v1.1: 11 November 2026) |
| Course | Introduction to Software Engineering |
| Section | SE-3D |
| Instructor | Isma Ul Hassan |
| Team | Aiman Noor (25I-2555), Minal Ali (25I-3027), Aakash Ijaz (22I-2606) |
| Client | Samia Ali, 3rd-semester Software Engineering student, COMSATS Islamabad |

## 2. Problem Statement and Background

### 2.1 Problem Statement

University students lack a single trusted place to find compatible friends, study partners, and roommates, and to handle shared logistics like splitting bills and pooling rides.

### 2.2 Background

During the empathy session, Samia Ali explained that she meets people mostly by chance through classes, mutual friends, WhatsApp groups, and other social channels. These interactions do not reliably indicate compatibility.

Her current channels are scattered across different platforms. WhatsApp and social media cannot confirm whether someone is a genuine university student. Knowing that another person is a verified university student makes her feel safer.

Shared bills are tracked through WhatsApp, notes, calculations, or memory. Samia confirmed that someone had forgotten to pay, creating confusion about shared expenses.

The client selected a combined verified student platform and identified the student profile and matching system as the first priority. She approved Prototype 3.

## 3. User Need, User-Level Goals, and Product Intent

### 3.1 User Need

University students need a trustworthy way to find people who suit them, and to organise living, travel and shared costs with those people, without relying on chance or scattered groups.

### 3.2 User-Level Goals

1. Find genuine fellow students who are compatible as friends, study partners and roommates.
2. Share rides and split costs with people they trust, without confusion about who owes what.

### 3.3 Product Intent

Help verified students of COMSATS, FAST and NUST find compatible friends, study partners and roommates, and organise rides and shared bills with them, in one trusted place.

## 4. Goals and Non-Goals

### 4.1 Goals

| ID | Goal |
|---|---|
| G1 | Only genuine, verified students can use the platform, and reports are acted on by an admin. |
| G2 | Students can build a profile and find compatible friends, study partners and roommates by Match Score. |
| G3 | Students connect safely: contact details are shared only after both agree, and students can withdraw, block or report. |
| G4 | Students can find a room or roommate through Room Listings and roommate matching, with an optional same-gender limit. |
| G5 | Students can offer and join rides with other verified students, with an optional same-gender limit and ratings after a confirmed ride. |
| G6 | Students can split shared bills and see who owes what. |

### 4.2 Non-Goals

| ID | Non-goal | Reason |
|---|---|---|
| NG1 | Societies hub | Appears only in Prototype 3 and was never raised by Samia as a need. |
| NG2 | Study circles and shared notes | Appear only in Prototype 3 and add file-sharing scope. |
| NG3 | In-app messaging | Contact sharing after acceptance meets the identified need. |
| NG4 | Payments, fares or money transfers inside the platform | These are beyond the team's control. |
| NG5 | Official or paid drivers | Driver checks are beyond the team's control. |
| NG6 | Universities other than COMSATS, FAST and NUST | A fixed list keeps verification manageable. |
| NG7 | A separate mobile app | The platform is a website. |

## 5. Users and Stakeholders

### 5.1 Primary Users

**Verified Students of COMSATS, FAST and NUST (Islamabad campuses)** seeking friends, study partners, roommates, rides or bill splitting. Some students may also offer rides or list rooms.

### 5.2 Admin

One admin role is responsible for:
- Reviewing reports.
- Dismissing reports.
- Removing accounts.
- Managing allowed university email endings.
- Resolving Ride Disputes (confirming a ride as completed or as a no-show, or removing a disputed rating).

### 5.3 Other Stakeholders

- COMSATS, FAST and NUST, whose official university emails are used for verification.
- The three-member development team.

## 6. Glossary (Ubiquitous Language)

### 6.1 Verified Student

A student of COMSATS, FAST or NUST (Islamabad campuses) who registered with an official university email and entered the correct one-time code. Shown with a verified badge. Only Verified Students can view profiles and contact others. Not the same as a registered but unverified user.

### 6.2 Connection Request

A request from one Verified Student to another to connect in one category: friend, study partner or roommate. It ends when accepted, rejected (by the recipient), withdrawn (by the sender), or cancelled automatically by blocking, account deletion or removal, or a Room Listing being marked filled. Not the same as a Connection or a Seat Request.

### 6.3 Connection

The link between two Verified Students in one category after a Connection Request is accepted. Both can then see each other's contact details (a phone or WhatsApp number, never the university email). Removed by blocking or account deletion.

### 6.4 Match Score

The whole-number percentage (0% to 100%) shown between two students in one category, calculated as a weighted sum of how closely that category's profile fields match (BR-20). Results are sorted highest first, with equal scores ordered by BR-22. A student who has not filled in a field of the category is handled by BR-21.

Fields used per category (D-06): friend: interests and availability; study partner: degree, semester, study habits and availability; roommate: budget, preferred location, cleanliness, sleep habits and smoking. Weights, matching rules, missing-data handling and tie-breaking are fixed in BR-20 to BR-22, with worked examples in Appendix A.

### 6.5 Room Listing

A post by a Verified Student offering a place in a room, with location, rent share, target move-in date and places available. One active listing per student. Filled only when the lister marks all places as taken; filled listings are hidden from search.

Accepting a roommate Connection Request does not change places available; the lister updates them (D-B02).

### 6.6 Ride Offer

A post by a Verified Student offering seats on a trip, with start point, destination, date, departure time and seats offered. Available seats = seats offered minus accepted Seat Requests. No fares.

### 6.7 Seat Request

A request from a Verified Student to join a specific Ride Offer. It ends when accepted, rejected, or cancelled automatically (last seat taken by someone else, ride cancelled, or blocking). A student has joined the ride only once their Seat Request is accepted, and can later cancel their accepted seat, which frees it again.

### 6.8 Shared Expense

A bill recorded by the student who paid it (the payer), split equally or by custom amounts among students they have a Connection with in any category (friend, study partner or roommate). Each share is marked paid individually; the expense is settled when every share is paid. No money moves through the platform.

### 6.9 Ride Completion

The state of a seat after departure in which the Ride Offer owner and the rider have both confirmed that the rider rode, within 48 hours after the departure time (BR-23). A departure time that has passed does not by itself make a ride completed. Only a Completed seat can be rated. Not the same as a Ride Offer being cancelled or full.

### 6.10 No-show

A seat whose accepted rider did not ride: the rider marks "I did not ride", or the owner marks "No-show" and the rider does not respond within the confirmation window (BR-23, BR-24). A no-show seat cannot be rated. An owner who does not turn up is not a no-show; the rider reports the owner under FR-05.

### 6.11 Rating

A whole-number score from 1 to 5 stars that a rider with a Completed seat gives once to the Ride Offer owner for that ride, with one correction allowed (BR-25, BR-26). There is no written comment.

### 6.12 Ride Dispute

A disagreement about a seat that the admin resolves (BR-27). Two kinds: a confirmation conflict (the owner marks "No-show" while the rider marks "I rode", or the rider marks "The owner did not show" while the owner marks "Rode"), and a rating challenge raised by the owner on factual grounds.

Note on roles: seeker, lister, rider, Ride Offer owner and payer are roles a Verified Student takes in a flow, not separate account types. A prospective student has not verified yet. The admin (5.2) is the only other account type.

## 7. Functional Requirements

### FR-01 — Registration and Verification

The system shall allow a prospective student to register and verify their account using an official university email and a one-time code.

**Source decision IDs:** D-04, D-B12  
**Goal traceability:** G1

### FR-02 — Profile Management

The system shall allow a Verified Student to create and edit their profile (except university and university email) and to delete their account.

**Source decision IDs:** D-05, D-09  
**Goal traceability:** G2

### FR-03 — Compatibility Matching

The system shall allow a Verified Student to find compatible students in a chosen category (friend, study partner or roommate), ranked by Match Score, filtered by degree and semester, and, for roommates, limited to the same gender if they choose.

**Source decision IDs:** D-05, D-06, D-B07, CD-01 to CD-05  
**Goal traceability:** G2

### FR-04 — Connection Requests

The system shall allow a Verified Student to send or withdraw a Connection Request, and the recipient to accept or reject it; once accepted, both students can see each other's contact details.

**Source decision IDs:** D-07, D-B13  
**Goal traceability:** G3

### FR-05 — Blocking and Reporting

The system shall allow a Verified Student to block another student or report them to an admin.

**Source decision IDs:** D-08, D-B10  
**Goal traceability:** G3, G1

### FR-06 — Room Listing Search

The system shall allow a Verified Student to browse Room Listings filtered by budget and location, limited to the same gender if they choose, and send the lister a roommate Connection Request. Listings are ordered by roommate Match Score, highest first, and listings without a Match Score come last (BR-21, BR-22).

**Source decision IDs:** D-B01, D-B07, CD-03  
**Goal traceability:** G4

### FR-07 — Room Listing Management

The system shall allow a Verified Student offering a room to create, edit, mark filled, and delete their Room Listing.

**Source decision IDs:** D-B01, D-B02, D-B19  
**Goal traceability:** G4

### FR-08 — Ride Offer Management

The system shall allow a Verified Student to create, edit and cancel their own Ride Offer before departure.

**Source decision IDs:** D-B03, D-B19, D-B21  
**Goal traceability:** G5

### FR-09 — Ride Offer Search

The system shall allow a Verified Student to find Ride Offers filtered by destination and date, limited to the same gender if they choose.

**Source decision IDs:** D-B03, D-B07  
**Goal traceability:** G5

### FR-10 — Seat Requests

The system shall allow a Verified Student to send a Seat Request or cancel their accepted seat before departure, and the Ride Offer owner to accept or reject Seat Requests.

**Source decision IDs:** D-B03, D-B04, CD-08  
**Goal traceability:** G5

### FR-11 — Ride Completion, No-shows and Ratings

After a Ride Offer's departure time, the system shall let the owner and each rider whose Seat Request was accepted at departure confirm whether the ride happened; shall record each seat as Completed, No-show, Disputed or Not completed under the agreed completion rule (BR-23, BR-24, BR-27); and shall allow a rider whose seat is Completed to rate the owner once from 1 to 5 stars and correct that rating once (BR-19, BR-25, BR-26).

**Source decision IDs:** D-B03, client confirmed 25 October 2026, CD-06 to CD-12  
**Goal traceability:** G5

### FR-12 — Shared Expense Recording

The system shall allow a payer to record a Shared Expense and split it equally or by custom amounts among students they have a Connection with in any category.

**Source decision IDs:** D-B05  
**Goal traceability:** G6

### FR-13 — Shared Expense Tracking and Management

The system shall allow every student in a Shared Expense to see the total, each share and who owes what, and the payer to mark shares as paid and to edit or delete the expense while no share is paid.

**Source decision IDs:** D-B05, D-B06  
**Goal traceability:** G6

### FR-14 — Notifications

The system shall allow a Verified Student to view their notifications about requests, rides (including ride confirmations and Ride Dispute decisions), Shared Expenses and reviewed reports.

**Source decision IDs:** D-B18, CD-06  
**Goal traceability:** G3, G4, G5, G6

### FR-15 — Admin Report and Verification Management

The system shall allow an admin to review reports, dismiss a report, remove an account, resolve Ride Disputes, and manage allowed university email endings.

**Source decision IDs:** D-B10, D-B11, CD-11  
**Goal traceability:** G1

## 8. Non-Functional Requirements

### NFR-01 — Usability

A first-time user (a COMSATS, FAST or NUST student who has never used the platform) can complete verification and profile creation within 10 minutes without help from anyone, timed from opening the registration page to saving the completed profile. An attempt with an error or an unfinished profile counts as failed.

**Source decision ID:** D-B16

### NFR-02 — Performance

On the test website with test data and an ordinary internet connection:
- Match results appear within 3 seconds.
- Profiles load and requests are confirmed within 2 seconds.
- Time is measured from click or tap to full display.
- Each operation is tested 10 times on the same laptop and connection and must meet its limit in at least 9 of 10 attempts.

**Source decision ID:** D-B16

### NFR-03 — Security and Privacy

Only signed-in Verified Students can view profiles, Room Listings and Ride Offers. Contact details (phone or WhatsApp number) are visible only to the two students in an accepted Connection Request or Seat Request, and stop being visible when that Connection is removed or the seat or Ride Offer is cancelled. The university email is never shown to other students.

**Source decision IDs:** D-B08, D-B17

### NFR-04 — Compatibility

Every core FR (FR-01 to FR-15) can be completed, meaning its acceptance criteria pass, on a phone screen 360 pixels wide held upright and on a laptop at 1366 x 768 or larger, using the latest Google Chrome.

**Source decision IDs:** D-B16, C-01

## 9. Business Rules

### BR-01 — Platform Eligibility

Only Verified Students of COMSATS, FAST, and NUST Islamabad campuses are eligible platform users.

**Source decision IDs:** D-01, D-04

### BR-02 — Profile Fields and Matching

University and university email are fixed profile fields; other profile fields may be edited, and matching uses the latest profile details.

**Source decision IDs:** D-05, D-09

### BR-03 — Connection Request Categories

A Connection Request belongs to one category: friend, study partner, or roommate. Only one pending request per pair per category is allowed, and different categories are handled separately.

**Source decision IDs:** D-07, D-B13

### BR-04 — Connection Creation

Accepting a Connection Request creates a Connection and shares contact details between the students.

**Source decision ID:** D-07

### BR-05 — Blocking

Blocking prevents the blocked student from seeing the blocker's profile or sending requests; it cancels pending requests and removes the Connection.

**Source decision IDs:** D-08, D-B14

### BR-06 — Room Listing Limits and Filled Listings

A student may have only one active Room Listing at a time. A Room Listing marked filled is hidden, and its pending requests are cancelled with notice.

**Source decision IDs:** D-B01, D-B02, D-B19

### BR-07 — Ride Offer Departure-Time Overlap

A student may post several Ride Offers only when their departure times do not overlap. Two of the same student's active Ride Offers overlap only when they have the **same departure date and time** (for example, Monday 9:00 and Monday 9:00 overlap; Monday 9:00 and Monday 9:30 do not; Monday 9:00 and Tuesday 9:00 do not).

A Ride Offer whose departure time is already in the past is refused when created or edited. There is no upper limit on how far ahead a Ride Offer may be posted.

**Source decision ID:** D-B19, HD-03 (answers OQ-21), HD-12 (answers OQ-23)

### BR-08 — Seat Allocation

The first accepted Seat Request gets the last available seat. Other pending Seat Requests are cancelled when that seat is taken; a newly freed seat reopens the Ride Offer.

**Source decision ID:** D-B04

### BR-09 — Ride Offer Cancellation Deadline

A Ride Offer cannot be cancelled after its departure time.

**Source decision ID:** D-B21

### BR-10 — Shared Expense Changes

Only the payer may change paid status. Once any share is paid, the amount and participants cannot be changed.

**Source decision ID:** D-B06

### BR-11 — Blocking and Shared Expenses

Blocking does not remove Shared Expenses. Upcoming accepted seats between blocked students are cancelled.

For a Ride Offer that has already departed, blocking does not delete or change the historical ride record: confirmations, ratings, the no-show count and Ride Disputes continue as normal under BR-23 to BR-27, but contact details between the two students stop being visible immediately.

**Source decision ID:** D-B14, HD-02, HD-10 (answers OQ-24)

### BR-12 — Account Deletion

An account deletion removes the student's profile, requests, listings, upcoming rides, and Connections, while Shared Expenses remain attributed to "Deleted student".

Rides that have already departed are kept as historical records:
- The deleted student's seats whose confirmation is still open end as Not completed.
- Ratings the deleted student already gave keep counting and are shown as given by "Deleted student".
- If the deleted student was the Ride Offer owner, no new ratings can be given for that ride.
- Contact details of the deleted student are no longer visible to anyone.

Admin account removal follows the same behaviour (EC-25).

**Source decision ID:** D-B09, HD-02, HD-11 (answers OQ-24)

### BR-13 — Report Confidentiality and Account Status

A reported student's account stays active during review, and the reported student is never told who reported them.

**Source decision IDs:** D-08, D-B10

### BR-14 — Same-Gender Limit

A student who turns on the same-gender limit sees only students of the same gender in roommate matching, Room Listings and Ride Offers.

**Source decision ID:** D-B07

### BR-15 — Re-registration After Account Removal

A student whose account was removed by the admin cannot register again with the same university email.

To enforce this, the system keeps the removed university email on a list of removed emails.

**Source decision ID:** D-08

### BR-16 — Shared Expense Created by a Deleted Payer

A Shared Expense created by a deleted payer can no longer be modified.

**Source:** EC-03

### BR-17 — Report Status

A Report remains open if the reported student blocks the reporter or edits the reported content. The Report is closed if the reported student's account is deleted.

**Source:** EC-08

### BR-18 — Ride Offer Seat Count

The number of seats offered can never be reduced below the number of accepted Seat Requests.

**Source:** EC-11

### BR-19 — Ride Rating Eligibility

Only riders whose Seat Requests were accepted at the time of departure and whose seat is Completed under BR-23 can rate the Ride Offer owner, and only within the rating window in BR-26. Each eligible rider can submit only one rating per ride, with one correction allowed under BR-26. Cancelled rides and seats cancelled before departure cannot be rated. A passed departure time alone never makes a rider eligible.

**Source:** EC-17, EC-18, CD-06

### BR-20 — Match Score Calculation

Match Score = the sum, over the category's fields, of (field weight × field similarity). Each similarity is between 0 and 1 and the weights in a category add up to 100, so the score is between 0 and 100. The result is rounded half up to a whole percent (67.5 becomes 68). The calculation uses exact fractions, or at least four decimal places, before rounding. The score is the same whichever of the two students is searching, and filters and the same-gender limit never change it. Appendix A gives worked examples.

Weights:

| Category | Field | Weight |
|---|---|---|
| Friend | Interests | 70 |
| Friend | Availability | 30 |
| Study partner | Study habits | 35 |
| Study partner | Availability | 30 |
| Study partner | Degree | 20 |
| Study partner | Semester | 15 |
| Roommate | Preferred location | 25 |
| Roommate | Budget | 25 |
| Roommate | Cleanliness | 20 |
| Roommate | Sleep habits | 15 |
| Roommate | Smoking | 15 |

Matching rules (field similarity):

| Field | Profile value | Similarity |
|---|---|---|
| Interests | One or more choices from the platform's interest list | Shared choices ÷ all choices of both students together |
| Availability | One or more weekly time slots | Shared slots ÷ all slots of both students together |
| Degree | One degree programme | 1 if the same, 0 if different |
| Semester | A whole number | 1 if the same, 0.5 if they differ by 1, 0 if they differ by more |
| Study habits | One choice from a fixed list | 1 if the same, 0 if different |
| Budget | Monthly rent budget in PKR | Lower budget ÷ higher budget |
| Preferred location | One area from a fixed list | 1 if the same, 0 if different |
| Cleanliness | 1 (relaxed) to 5 (very tidy) | 1 − (difference ÷ 4) |
| Sleep habits | Early, Flexible or Late | 1 if the same, 0.5 if next to each other (Early–Flexible, Flexible–Late), 0 for Early–Late |
| Smoking | Yes or No | 1 if the same, 0 if different |

**Source:** D-06, CD-01, CD-02, CD-04

### BR-21 — Match Score Missing Data

1. A student who has not filled in every field of the chosen category sees no results or scores and is asked to complete the missing fields. No partial score is calculated.
2. A candidate who has not filled in every field of the chosen category is not listed in that category. The candidate is never shown with a 0% score, and no default value is filled in for a missing field.
3. In Room Listing search (FR-06), listings are filtered by budget and location only, so they stay visible. If the seeker or the lister lacks roommate details, that listing shows "Match Score not available" and comes after all listings that have a score.
4. Interests and availability count as filled in only when at least one choice is selected.
5. Scores are always calculated from the current profile details (BR-02).

**Source:** D-06, CD-03

### BR-22 — Match Score Ordering and Tie-breaking

Results are ordered by these steps, each applied only when the previous steps leave students equal:

1. Highest displayed (rounded) Match Score first.
2. Higher unrounded contribution on each field in this order, the first field that differs deciding:
   - Friend: interests, availability.
   - Study partner: study habits, availability, degree, semester.
   - Roommate: preferred location, budget, cleanliness, sleep habits, smoking.
3. A student from the searcher's own university first.
4. Earlier registration date first, then lower account ID, so the same data always gives the same order.

Room Listings use the roommate order.

**Source:** D-06, CD-05

### BR-23 — Ride Completion

A seat counts as a completed ride only when the Ride Offer owner and the rider both confirm it. A passed departure time alone never completes a seat.

- **Who confirms:** the owner and each rider whose Seat Request was still accepted at departure. A rider who cancelled before departure is not asked.
- **When:** from the departure time until 48 hours after it. A mark saved at exactly 48 hours is accepted; a later one is refused.
- **What each marks:** the owner marks each accepted rider "Rode" or "No-show". The rider marks "I rode", "I did not ride" or "The owner did not show".
- **Changing a mark:** each person can change their own mark until the window closes or the seat is Completed.
- **Completion:** the seat becomes Completed as soon as both marks are "Rode". In every other case the outcome is set when the window closes, using this table:

| Rider's mark | Owner marked "Rode" | Owner marked "No-show" | Owner made no mark |
|---|---|---|---|
| "I rode" | Completed | Disputed | Not completed |
| "I did not ride" | No-show | No-show | No-show |
| "The owner did not show" | Disputed | Not completed | Not completed |
| No mark | Not completed | No-show | Not completed |

- **Not completed** means nothing is recorded against either student and the seat cannot be rated.
- **Reminders:** both students are notified at departure time, and a student who has not marked is reminded 24 hours later.

**Source:** F-05, OQ-20, CD-06, CD-07

### BR-24 — No-show Handling

- A seat with a final No-show outcome cannot be rated and adds 1 to the rider's no-show count. Seats that are Disputed or Not completed do not count.
- The count is shown as "No-shows: n" to the rider and to a Ride Offer owner reviewing that rider's Seat Request. It does not cause an automatic block, restriction or removal; account removal stays an admin decision (BR-13).
- A rider who cancelled the seat before departure is not a no-show (BR-19).
- If the owner does not turn up, the rider marks "The owner did not show". The seat is Not completed, no rating is possible, and the rider is offered a Report on the owner under FR-05. No count is kept for owners.

**Source:** F-05, OQ-20, CD-08, CD-12

### BR-25 — Rating Scale and Display

- A rating is a whole number of stars from 1 to 5, and it is required. There is no written comment.
- Other students see the owner's average rating (one decimal place) and the number of ratings. With fewer than three ratings they see only "New – n rating(s)" and no average.
- The owner sees each rating with the ride it belongs to, but not the rider's name. The admin sees both.

**Source:** OQ-19, EC-18, CD-09

### BR-26 — Rating Window and Correction

- **Rating window:** 7 days from the moment the seat became Completed. A rating saved exactly 7 days after completion is accepted; after that no rating can be submitted.
- **Correction:** a rider can change the stars once, within 24 hours after first submitting the rating (exactly 24 hours is accepted) and while the rating window is open. The change replaces the rating; it does not add a second one. After that the rating is locked.

**Source:** OQ-19, EC-18, CD-10

### BR-27 — Ride Disputes

**Confirmation conflict.** A seat that is Disputed under BR-23 goes to the admin automatically when the window closes. The admin sees the ride details and both marks, and chooses one outcome:
- Confirm completed: the seat becomes Completed and the rider gets a new 7-day rating window from the decision.
- Confirm no-show: the seat becomes a No-show and counts under BR-24.
- Not determined: the seat becomes Not completed and nothing is recorded against either student.

**Rating challenge.** An owner can challenge a received rating within 7 days after it was saved, and only on one of two factual grounds: "the rider was not on this ride" or "the rating was submitted outside the rules". A score that is merely low is not a ground. The admin chooses Keep rating or Remove rating. The rating counts in the average while the challenge is under review. A removed rating cannot be replaced by the same rider.

Both students are notified of every decision. One dispute of each kind is allowed per seat.

**Source:** OQ-19, OQ-20, CD-11

## 10. Constraints

### C-01 — Website Delivery

The solution shall be delivered as a website, not as a separate mobile app.

**Source decision ID:** D-B20

### C-02 — Semester and Team Limit

The solution shall be built and demonstrated within the current semester by the three-member team.

**Source decision ID:** D-B20

### C-03 — Verification Method

Student verification must use an official university email and a one-time code.

**Source decision ID:** D-04

## 11. Main Flows and Edge Cases

### 11.1 FR-01 — Registration and Verification

**Main flow**

- **Trigger:** A student wants to join.
- **Actors:** Student, system.
- **Sequence:**
  1. Student enters an official university email.
  2. System checks the allowed email ending.
  3. System sends a one-time code.
  4. Student enters the code.
  5. System marks the account as a Verified Student.
  6. System takes the student to profile creation.
- **Outcome:** Verified Student.

**Edge cases**

**EC-01 — Delayed, missing, expired or incorrect code**

The student stays unverified. They can retry a wrong code, must request a new code after several wrong attempts, and can resend a missing or expired code after a short wait.

**OPEN QUESTION:** OQ-12 — What is the exact code-validity period, attempt limit, and resend waiting period for verification?

### 11.2 FR-02 — Profile Management

**Main flow**

- **Trigger:** A student sets up, updates or deletes their profile.
- **Actors:** Verified Student, system.
- **Sequence:**
  1. Student opens their profile.
  2. Student fills or edits required fields, including roommate fields if using roommate search. Photo is optional.
  3. Student saves the profile.
  4. System checks and saves the changes; matching uses the new details.
  5. To leave, the student confirms Delete account.
  6. System removes the profile, requests, listings, rides and Connections. Shared Expenses show "Deleted student".
- **Outcome:** Profile saved or account deleted.

**Edge cases**

**EC-02 — Profile edited or save fails**

Matching uses new details on save. A failed save changes nothing and the student is told.

**EC-03 — Account deleted with active records**

Requests are cancelled; upcoming seats are cancelled and the owner is notified; listings, rides and Connections are removed; Shared Expenses remain attributed to "Deleted student". A deleted payer's Shared Expense cannot be changed under BR-16.

### 11.3 FR-03 — Compatibility Matching

**Main flow**

- **Trigger:** A student wants a friend, study partner or roommate.
- **Actors:** Verified Student, system.
- **Sequence:**
  1. Student chooses a category.
  2. System checks that the student has filled in every field of that category (BR-21).
  3. Student optionally applies degree and semester filters and the same-gender limit for roommate matching.
  4. System calculates Match Scores from current profile details (BR-20); students who lack a field of the category are left out (BR-21).
  5. System lists students by Match Score, highest first, shown as a whole percent, with equal scores ordered by BR-22, profile basics and a verified badge.
  6. Student opens a profile.
- **Outcome:** Ranked list of matching students.

**Edge case**

**EC-04 — Result no longer current**

The system shows "This profile is no longer available" and removes the profile from the results.

**EC-27 — Searcher has not completed the category's fields**

No results or scores are shown; the student is asked to complete the missing fields (BR-21).

**EC-28 — Candidate or Room Listing lister lacks a field**

A candidate missing a field of the category is not listed and is never shown as 0%. In Room Listing search the listing stays visible with "Match Score not available" and comes last (BR-21).

**EC-29 — Equal scores**

Students with the same displayed score are ordered by the field-by-field tie-break in BR-22, so the same data always gives the same order. Exact halves round up (BR-20).

### 11.4 FR-04 — Connection Requests

**Main flow**

- **Trigger:** A student wants to connect.
- **Actors:** Sender, recipient, system.
- **Sequence:**
  1. Sender sends a Connection Request with a category.
  2. System checks that there is no pending request, no existing Connection and no block.
  3. Recipient is notified.
  4. Recipient accepts or rejects the request; the sender can withdraw it while pending.
  5. If accepted, a Connection is created and contact details are shared.
- **Outcome:** Connection exists.

**Edge cases**

**EC-05 — Simultaneous requests**

The first saved request is kept; the other student sees it as an incoming request.

**EC-06 — No response or block during a pending request**

The request stays pending. Blocking always wins.

**OPEN QUESTION:** OQ-03 — Do pending Connection Requests expire, and if so, when?

### 11.5 FR-05 — Blocking and Reporting

**Main flow**

- **Trigger:** A student feels unsafe or sees misuse.
- **Actors:** Student, other student, admin, system.
- **Sequence:**
  1. The student either blocks another student or submits a Report with a reason.
  2. When blocking, pending requests are cancelled, the Connection is removed, upcoming shared seats are cancelled, profiles are hidden, and Shared Expenses remain.
  3. When reporting, the Report is sent to the admin and the reporter remains anonymous.
- **Outcome:** Student blocked or Report waiting for admin review.

**Edge cases**

**EC-07 — Blocking with shared seats and expenses**

Upcoming seats are cancelled; Shared Expenses remain; the payer can still mark shares as paid. Disputes are handled outside the platform.

**EC-08 — Reported student blocks the reporter, edits content or deletes their account**

The Report stays open if the reported student blocks the reporter or edits the reported content. It is closed if the account is deleted.

**OPEN QUESTION:** OQ-18 — Should a copy of the reported content be retained for the admin to review, even if the original content is edited or deleted?

### 11.6 FR-06 — Room Listing Search

**Main flow**

- **Trigger:** A student is looking for a room.
- **Actors:** Seeker, lister, system.
- **Sequence:**
  1. Seeker opens Room Listings.
  2. Seeker filters by budget and location and optionally turns on the same-gender limit.
  3. System displays active listings with the lister's roommate details and Match Score, highest first; a listing without a Match Score shows "Match Score not available" and comes last (BR-21, BR-22).
  4. Seeker sends a roommate Connection Request.
- **Outcome:** Request sent.

**Edge case**

**EC-09 — Listing filled, deleted or edited**

The system shows "This listing is no longer available" when appropriate and displays the latest details before sending a request.

### 11.7 FR-07 — Room Listing Management

**Main flow**

- **Trigger:** A student has a place to fill.
- **Actors:** Lister, system.
- **Sequence:**
  1. Lister creates a Room Listing.
  2. System checks that the student has no other active listing.
  3. Listing becomes visible in search.
  4. Lister edits the listing or updates available places.
  5. Lister can mark the listing filled, which hides it and cancels pending requests with notice, or delete it.
- **Outcome:** Listing remains visible until filled or deleted.

**Edge case**

**EC-10 — Second listing or marking filled**

A second active listing is refused. Marking a listing filled cancels pending requests with notice.

### 11.8 FR-08 — Ride Offer Management

**Main flow**

- **Trigger:** A student is travelling with free seats.
- **Actors:** Ride Offer owner, system.
- **Sequence:**
  1. Owner creates a Ride Offer.
  2. System checks for overlapping departure times.
  3. Ride Offer becomes visible in search.
  4. Owner can edit it.
  5. Owner can cancel it before departure; everyone with Seat Requests is notified.
- **Outcome:** Ride Offer remains available until full, cancelled or departed.

**Edge cases**

**EC-11 — Ride Offer edited**

Overlapping departure times (same date and time, BR-07) and departure times in the past are refused; changes notify requesters; accepted riders can cancel their seats; the number of seats cannot be reduced below the number of accepted Seat Requests.

**EC-12 — Owner cancels close to departure**

Cancellation is allowed until departure. All Seat Requests are cancelled, everyone is notified, and contact visibility ends.

### 11.9 FR-09 — Ride Offer Search

**Main flow**

- **Trigger:** A student needs a ride.
- **Actors:** Rider, system.
- **Sequence:**
  1. Rider filters Ride Offers by destination and date and optionally turns on the same-gender limit.
  2. System displays Ride Offers with free seats that have not yet departed, including the owner's profile and verified badge.
- **Outcome:** Suitable Ride Offers are listed.

**Edge cases**

**EC-13 — Ride full or departed**

The system shows "This ride is no longer available". No Seat Request can be made.

**EC-14 — Ride Offer details changed**

Search results show current details, and requesters are notified.

### 11.10 FR-10 — Seat Requests

**Main flow**

- **Trigger:** A student wants a seat.
- **Actors:** Rider, Ride Offer owner, system.
- **Sequence:**
  1. Rider sends a Seat Request.
  2. Owner is notified.
  3. Owner accepts or rejects the request, seeing the rider's no-show count (BR-24).
  4. If accepted, available seats decrease by one and contact details are shared.
  5. When the last seat is taken, other pending Seat Requests are cancelled.
  6. Rider can cancel an accepted seat before departure, freeing the seat.
- **Outcome:** Confirmed seat.

**Edge cases**

**EC-15 — Two riders want the last seat**

The first saved acceptance wins. The second fails with "ride is full".

**EC-16 — Rider and owner cancel at the same time**

The first saved action applies. Everyone is notified and contact visibility ends.

### 11.11 FR-11 — Ride Completion, No-shows and Ratings

**Main flow**

- **Trigger:** A Ride Offer's departure time passes and at least one rider's Seat Request was accepted at departure.
- **Actors:** Accepted rider, Ride Offer owner, admin (disputes only), system.
- **Sequence:**
  1. System notifies the owner and each accepted rider to confirm the ride; the 48-hour confirmation window opens (BR-23).
  2. Owner marks each accepted rider "Rode" or "No-show". Each rider marks "I rode", "I did not ride" or "The owner did not show". Each can change their own mark until the window closes or the seat is Completed.
  3. When both marks are "Rode", the seat becomes Completed at once and the 7-day rating window opens. Otherwise, when the window closes, the system sets Completed, No-show, Disputed or Not completed from the table in BR-23.
  4. A rider with a Completed seat rates the owner from 1 to 5 stars; the rating is saved to the owner's profile (BR-25).
  5. The rider can correct the rating once within 24 hours (BR-26).
  6. A Disputed seat goes to the admin; the owner can challenge a received rating within 7 days of its being saved (BR-27).
- **Outcome:** Seat Completed and rated, or recorded as No-show, Not completed or Disputed.

**Edge cases**

**EC-17 — Rating a cancelled ride or seat**

Only riders whose Seat Requests were accepted at departure are asked to confirm and can rate. A ride cancelled before departure, and a seat cancelled by the rider before departure, are never confirmed or rated.

**EC-18 — Multiple ratings or corrections**

One rating per rider per ride. One correction within 24 hours; any later or second change is refused (BR-26).

**EC-30 — Owner or rider does not respond**

When the window closes without both marks, the seat is Not completed under BR-23. Nothing is recorded against either student and no rating is possible. The departure time having passed is not evidence that the ride happened.

**EC-31 — Marks disagree**

The seat is Disputed when the window closes and goes to the admin (BR-27). Until then either person can correct their own mark; for example, an owner who marked "No-show" by mistake can change it to "Rode", which completes the seat.

**EC-32 — Rider no-show**

The seat is a No-show, cannot be rated, and adds 1 to the rider's no-show count (BR-24).

**EC-33 — Owner does not turn up**

The rider marks "The owner did not show". The seat is Not completed, no rating is possible, and the rider is offered a Report on the owner (BR-24).

**EC-34 — Mark, rating or correction after the time limit**

A mark after 48 hours, a rating after the 7-day rating window, or a correction after 24 hours is refused with a message. A time exactly at the limit is accepted.

**EC-35 — Rating challenged**

The rating keeps counting while the admin reviews the challenge. The admin keeps or removes it (BR-27).

**EC-36 — Block, deletion or removal after departure** (answers OQ-24)

The historical ride record is kept. After a block, confirmations, ratings, the no-show count and disputes continue, but contact details stop being visible. After a deletion or removal, the deleted student's open seats end as Not completed, ratings they gave remain as "Deleted student", and a deleted owner can receive no new ratings (BR-11, BR-12).

### 11.12 FR-12 — Shared Expense Recording

**Main flow**

- **Trigger:** A student has paid a shared bill.
- **Actors:** Payer, participants, system.
- **Sequence:**
  1. Payer creates an expense with a title, PKR amount and date.
  2. Payer selects connected students.
  3. Payer chooses an equal or custom split.
  4. System checks that custom amounts equal the total.
  5. Participants are notified.
- **Outcome:** Shared Expense recorded.

**Edge cases**

**EC-19 — Selected student becomes ineligible**

Only students connected at save time can participate. The payer is told and the student is removed.

**EC-20 — Incorrect custom amounts**

The expense cannot be saved until the amounts equal the total.

### 11.13 FR-13 — Shared Expense Tracking and Management

**Main flow**

- **Trigger:** A student checks what is owed.
- **Actors:** Payer, participants, system.
- **Sequence:**
  1. Participants view the total, shares and who owes what.
  2. Participants pay outside the platform.
  3. Payer marks shares as paid.
  4. When all shares are paid, the expense is settled.
  5. Payer can edit or delete the expense while no share is paid.
- **Outcome:** Shared Expense settled.

**Edge cases**

**EC-21 — Simultaneous changes**

The first saved change applies. Editing is blocked once any share is paid.

**EC-22 — Disputed paid status**

Only the payer controls paid status. Disputes are handled outside the platform.

**OPEN QUESTION:** OQ-09 — Should a student be able to flag a disagreement about a Shared Expense?

### 11.14 FR-14 — Notifications

**Main flow**

- **Trigger:** An event affects a student.
- **Actors:** Verified Student, system.
- **Sequence:**
  1. An event occurs.
  2. System adds a notification.
  3. Student opens the notification list.
  4. Student clears notifications.
- **Outcome:** Student informed.

**Edge cases**

**EC-23 — Recipient logged out, deleted or ineligible**

Notifications are shown at the next sign-in, removed with a deleted account, and missing records show "no longer available".

**EC-24 — Clearing while new notifications arrive**

Only notifications already shown are cleared. Old notifications open to the current state.

### 11.15 FR-15 — Admin Report and Verification Management

**Main flow**

- **Trigger:** A Report or Ride Dispute arrives, or the allowed email list needs changing.
- **Actors:** Admin, system.
- **Sequence:**
  1. Admin opens the report list.
  2. Admin sees the reason, reporter, reported profile, listings and rides.
  3. Admin dismisses the Report or removes the account.
  4. A removed student is emailed and cannot re-register with the same email.
  5. Reporter is told that the Report was reviewed.
  6. For a Ride Dispute, admin opens the dispute list, sees the ride details and both marks or the challenged rating, and decides under BR-27; both students are notified.
  7. Admin can add or remove allowed email endings.
- **Outcome:** Report or Ride Dispute resolved.

**Edge cases**

**EC-25 — Removing an account with active records**

Account removal follows the account-deletion behaviour. Others are notified, and BR-16 applies.

**EC-26 — Admin conflicts or email list changes**

There is one admin role. List changes apply when saved, and the email ending is checked on submission.

## 12. Acceptance Criteria

The following are the final 50 acceptance criteria, linked to their corresponding functional requirements. Version 1.1 added 13 (AC-FR03-4 to AC-FR03-6, AC-FR06-4, AC-FR11-3 to AC-FR11-9, AC-FR15-4 and AC-FR15-5) and revised AC-FR03-1, AC-FR11-1 and AC-FR11-2. Worked data for the Match Score criteria is in Appendix A; the ride scenarios are in Appendix B.

### FR-01 — Registration and Verification

**AC-FR01-1**

Given a student with an allowed email ending who has not registered, When they submit the email and enter the correct, unexpired one-time code sent to it, Then their account is marked as a Verified Student and they are taken to profile creation.

**AC-FR01-2**

Given a student whose email ending is not on the allowed list, When they submit it, Then registration is refused, no code is sent, and the supported universities (COMSATS, FAST, NUST) are shown.

### FR-02 — Profile Management

**AC-FR02-1**

Given a Verified Student who fills all required fields (name, university, degree, semester, interests, study habits, availability, contact details) and saves, When they later change their availability and save again, Then the new availability appears on their profile and is used in their next match search.

**AC-FR02-2**

Given a Verified Student editing their profile, When they try to change their university or university email, Then those fields cannot be edited.

**AC-FR02-3**

Given a Verified Student with a Connection, a pending Connection Request, an active Room Listing and an active Ride Offer, When they confirm Delete account, Then their profile no longer appears in search, the request is cancelled, the Room Listing, Ride Offer and Connection are removed, and any Shared Expense they were in shows "Deleted student".

### FR-03 — Compatibility Matching

**AC-FR03-1**

Given a searching Verified Student with completed study partner fields (BSSE, semester 3, group study, available Monday to Thursday evenings) and the five other students in Appendix A.2, When the searching student chooses the study partner category, Then the list shows Usman 100%, Mariam 85%, Rayan 85%, Ali 80% and Sara 50% in that order, with Mariam above Rayan by the tie-break in BR-22.

**AC-FR03-2**

Given match results in any category, When the student filters by a degree and semester, Then only students with that degree and semester are shown.

**AC-FR03-3**

Given a student searching the roommate category with the same-gender limit on, and roommate searchers of both the same and a different gender, When results load, Then only students of the same gender are shown.

**AC-FR03-4**

Given a searching Verified Student with completed friend fields and the five other students in Appendix A.1, When they choose the friend category, Then the list shows Daniyal 86%, Hira 70%, Sana 50%, Bilal 40% and Kamran 40% in that order, with Bilal above Kamran by the tie-break in BR-22.

**AC-FR03-5**

Given a searching Verified Student with completed roommate fields and the six other students in Appendix A.3, where Nida and Omar both have an exact score of 67.5 and Rida has not filled in cleanliness, When they choose the roommate category, Then the list shows Farah 90%, Hamza 85%, Nida 68%, Omar 68% and Laiba 67% in that order, Nida is above Omar even though Omar registered earlier, and Rida is not listed.

**AC-FR03-6**

Given a Verified Student who has not filled in every roommate field, When they choose the roommate category, Then no results or scores are shown and they are asked to complete the missing fields.

### FR-04 — Connection Requests

**AC-FR04-1**

Given two Verified Students with no Connection and no pending request in the friend category, When one sends a friend Connection Request and the other accepts, Then a friend Connection exists, each can see the other's contact details, and neither can see the other's university email.

**AC-FR04-2**

Given a pending Connection Request, When the sender withdraws it, Then it no longer appears for the recipient and no Connection is created.

**AC-FR04-3**

Given a pending Connection Request, When the recipient rejects it, Then no Connection is created, the sender is notified, and no contact details are shared.

### FR-05 — Blocking and Reporting

**AC-FR05-1**

Given two Verified Students with a Connection and a pending study partner Connection Request between them, When one blocks the other, Then the Connection is removed, the pending request is cancelled, contact details are no longer visible, and the blocked student can no longer see the blocker's profile or send them a request.

**AC-FR05-2**

Given a Verified Student viewing another student's profile, When they submit a Report with a reason, Then the Report, including the reason, appears in the admin's report list, and the reported student cannot see who reported them.

### FR-06 — Room Listing Search

**AC-FR06-1**

Given active Room Listings with rent shares of PKR 12,000 and PKR 18,000 in location A, and one of PKR 12,000 in location B, When a seeker filters by a budget of PKR 15,000 and location A, Then only the PKR 12,000 listing in location A is shown, with the lister's roommate details and Match Score.

**AC-FR06-2**

Given a seeker with the same-gender limit turned on, and active Room Listings from students of both the same and a different gender, When they browse Room Listings, Then only listings from students of the same gender are shown.

**AC-FR06-3**

Given an active Room Listing, When a seeker sends the lister a roommate Connection Request, Then the lister receives a pending roommate Connection Request from that seeker.

**AC-FR06-4**

Given a seeker with completed roommate fields, and two active Room Listings within the seeker's filters, one from a lister whose Match Score is 85% and one from a lister who has not filled in the roommate fields, When the seeker browses Room Listings, Then the 85% listing is shown first with its score, and the other is shown after it with "Match Score not available" and can still receive a roommate Connection Request.

### FR-07 — Room Listing Management

**AC-FR07-1**

Given a Verified Student with no active Room Listing, When they create a listing with location, rent share, move-in date and places available, Then it appears in other students' Room Listing search.

**AC-FR07-2**

Given an active Room Listing with a pending roommate Connection Request, When the lister marks it filled, Then it disappears from search, the pending request is cancelled with a notification to its sender, and no new roommate Connection Request can be sent to it.

**AC-FR07-3**

Given a Verified Student with an active Room Listing, When they try to create a second Room Listing, Then it is refused with a message that only one active listing is allowed.

### FR-08 — Ride Offer Management

**AC-FR08-1**

Given a Verified Student with no other Ride Offer whose departure time overlaps, When they create a Ride Offer with start, destination, date, departure time and seats, Then it appears in Ride Offer search with those details.

**AC-FR08-2**

Given a Ride Offer with one accepted and one pending Seat Request, before departure, When the owner cancels it, Then it disappears from search, both Seat Requests are cancelled, both riders are notified, and the accepted rider can no longer see the owner's contact details.

### FR-09 — Ride Offer Search

**AC-FR09-1**

Given Ride Offers to two different destinations, When a rider filters by one destination and date, Then only Ride Offers to that destination on that date, with at least one free seat and not yet departed, are shown.

**AC-FR09-2**

Given a rider with the same-gender limit turned on, and Ride Offers from owners of both the same and a different gender, When they search, Then only Ride Offers from owners of the same gender are shown.

### FR-10 — Seat Requests

**AC-FR10-1**

Given a Ride Offer before departure with 1 free seat and two pending Seat Requests, When the owner accepts one, Then available seats become 0, the accepted rider can see the owner's contact details, and the other Seat Request is cancelled.

**AC-FR10-2**

Given a rider with an accepted seat before departure, When they cancel their seat, Then available seats increase by one, the owner is notified, and the rider can no longer see the owner's contact details.

**AC-FR10-3**

Given a pending Seat Request, When the owner rejects it, Then the rider is notified, available seats do not change, and no contact details are shared.

### FR-11 — Ride Completion, No-shows and Ratings

**AC-FR11-1**

Given a Ride Offer whose departure time has passed and a rider whose Seat Request was still accepted at departure, When the owner marks the rider "Rode" and the rider marks "I rode" within 48 hours after departure, Then the seat is Completed, the rider can rate the owner from 1 to 5 stars, the rating is saved to the owner's profile, and the rider cannot submit a second rating for that ride.

**AC-FR11-2**

Given a Ride Offer that was cancelled before departure, When a former rider opens it after the departure time, Then no confirmation or rating option is shown.

**AC-FR11-3**

Given a departed Ride Offer with an accepted rider whose no-show count is 0, When the rider marks "I did not ride", Then the seat is recorded as a No-show, no rating option is shown, the rider's no-show count becomes 1, and a Ride Offer owner reviewing that rider's later Seat Request sees "No-shows: 1".

**AC-FR11-4**

Given a departed Ride Offer with an accepted rider who marked "I rode", When 48 hours pass after departure without the owner marking, Then the seat is Not completed, no rating option is shown, nothing is recorded against either student, and the rider is told the ride could not be confirmed. A mark saved at exactly 48 hours is accepted; one saved later is refused.

**AC-FR11-5**

Given a rider who rated the owner 4 stars, When they change it to 2 stars within 24 hours of submitting and while the rating window is open, Then the owner has one rating from that rider, of 2 stars; and when they try to change it again, or try to change it after 24 hours, Then the change is refused and the rating stays as it was.

**AC-FR11-6**

Given a departed Ride Offer where the owner marked an accepted rider "No-show" and the rider marked "I rode", When 48 hours pass after departure without either mark changing, Then the seat is Disputed, it appears in the admin's Ride Dispute list with both marks, and no rating option is shown.

**AC-FR11-7**

Given the same situation before the 48 hours end, When the owner changes their mark to "Rode", Then the seat becomes Completed and the rider can rate the owner.

**AC-FR11-8**

Given an owner who received a rating, When the owner challenges it within 7 days of its being saved, Then the challenge can only be submitted with the ground "the rider was not on this ride" or "the rating was submitted outside the rules", it appears in the admin's Ride Dispute list, and the rating still counts in the owner's average while it is under review.

**AC-FR11-9**

Given an owner with two ratings, of 5 and 4 stars, When another student views the owner's profile, Then it shows "New – 2 ratings" and no average; and after a third rating of 3 stars it shows an average of 4.0 from 3 ratings. A rating of 0, 6 or no rating at all is refused.

### FR-12 — Shared Expense Recording

**AC-FR12-1**

Given a payer with two Connections, When they record a Shared Expense of PKR 3,000 split equally among themselves and both Connections, Then each of the three shares shows PKR 1,000 and both participants are notified.

**AC-FR12-2**

Given a payer using a custom split, When the custom amounts do not add up to the total, Then the expense is not saved and a message says the amounts must equal the total.

**AC-FR12-3**

Given a payer recording a PKR 3,000 Shared Expense with two Connections, When they set custom amounts of PKR 1,500, 1,000 and 500, Then the expense is saved with those shares.

### FR-13 — Shared Expense Tracking and Management

**AC-FR13-1**

Given a participant in a Shared Expense with two unpaid shares, When they open it, Then they see the total, each share, and how much each participant owes the payer.

**AC-FR13-2**

Given a Shared Expense with two unpaid shares, When the payer edits the total, Then the change is saved; when the payer then marks one share as paid, Then that share shows as paid and the expense can no longer be edited or deleted; when the second share is marked paid, the expense shows as settled.

### FR-14 — Notifications

**AC-FR14-1**

Given a Verified Student who has received a Connection Request, When they open their notifications list and then clear it, Then the notification is shown before clearing and is gone after.

### FR-15 — Admin Report and Verification Management

**AC-FR15-1**

Given a Report in the admin's list about a student with an active Room Listing and Ride Offer, When the admin removes the reported account, Then that account can no longer sign in, its Room Listing and Ride Offer are removed, the removed student receives an email, the reporter is told the report was reviewed, and registering again with the same email is refused.

**AC-FR15-2**

Given a signed-in admin and a university email ending not on the allowed list, When the admin adds that ending, Then a student registering with it is sent a one-time code.

**AC-FR15-3**

Given a Report in the admin's list, When the admin dismisses it, Then the reported student's account stays unchanged and the reporter is told the report was reviewed.

**AC-FR15-4**

Given a Disputed seat in the admin's Ride Dispute list, When the admin selects "Confirm completed", Then the seat becomes Completed, the rider has a new 7-day rating window from that decision, and both students are notified; and when the admin instead selects "Not determined", Then the seat becomes Not completed, nothing is recorded against either student, and no rating is possible.

**AC-FR15-5**

Given an owner with three ratings of 5, 4 and 1 stars and a challenge on the 1-star rating in the admin's list, When the admin selects "Remove rating", Then the owner has two ratings, the profile shows "New – 2 ratings" instead of an average, the rider cannot rate that ride again, and both students are notified; and when the admin selects "Keep rating" instead, Then the average of 3.3 from 3 ratings is unchanged.

## 13. Assumptions

### A-01 — Official University Email Access

Students have access to their official university email.

**Source decision ID:** D-04

### A-02 — External Payments and Agreements

Rent, ride and expense payments and agreements happen outside the platform.

**Source decision IDs:** D-03, D-B05

### A-03 — Contact Details

Contact details are a phone or WhatsApp number that each student chooses to share.

**Source:** Glossary, chat 04a

### A-04 — Client Confirmations

Client confirmations of D-B03, D-B05 and D-B07 were given by Samia on WhatsApp on 25 October 2026.

### A-05 — Pending Client Decisions

Decisions CD-01 to CD-12 (Appendix C) were proposed by the team on 11 November 2026 and reported as confirmed by Samia Ali. A-04 covers the earlier confirmations of 25 October 2026; CD-01 to CD-12 are confirmed separately, as recorded in Appendix C.

### A-06 — Fixed Option Lists

Matching fields are choices from fixed lists (interests, availability slots, study habits, areas), not free text. The exact lists are set during design; BR-20 applies to whichever lists are used.

### A-07 — Evidence of a Ride

The website has no way to check that a rider was physically on a ride. Ride completion therefore rests on both students confirming it, with the admin deciding conflicts (BR-23, BR-27).

## 14. Open Questions

The following matters were unresolved at v1.1. **As of v1.4 every one of them has a team decision** (Section 14.1 and Appendix D, D-15 to D-19); the table is kept for traceability.

| ID | Open question | Source |
|---|---|---|
| OQ-01 | How can students without an official university email register and verify their accounts? | D-04 |
| OQ-03 | Do pending Connection Requests expire, and if so, when? | D-07 |
| OQ-04 | Can a student send a new Connection Request after an earlier request was rejected? | D-07 |
| OQ-05 | What are the complete account-removal criteria, and can a removed student appeal? | D-08, D-B11 |
| OQ-06 | Can a student temporarily hide their profile from search without deleting their account? | D-09 |
| OQ-07 | Should a Room Listing be automatically removed after its move-in date? | D-B02 |
| OQ-08 | Should the system send reminders for unpaid Shared Expense shares? | D-B05 |
| OQ-09 | Should a student be able to flag a disagreement about a Shared Expense? | D-B06 |
| OQ-10 | What re-verification rules apply, and how long should data be retained after account deletion? | D-B09 |
| OQ-11 | Should admins be able to suspend an account temporarily while reviewing a report? | D-B10 |
| OQ-12 | What is the exact code-validity period, attempt limit, and resend waiting period for verification? | D-B12 |
| OQ-13 | How many students must the platform support at the same time? | D-B16 |
| OQ-14 | What sign-in method should be used after verification? | D-B17 |
| OQ-15 | Should notifications for events other than account removal also be sent by email? | D-B18 |
| OQ-16 | What should happen when a participant in a Shared Expense becomes unreachable? | D-B21 |
| OQ-17 | What hosting arrangements will be used for the website? | D-B20 |
| OQ-18 | Should a copy of the reported content be retained for the admin to review, even if the original content is edited or deleted? | EC-08 |
| OQ-21 | What time gap between two Ride Offers counts as overlapping? | F-06 |
| OQ-22 | How many first-time students should NFR-01 be tested with, and how many must finish within 10 minutes for it to pass? | F-13 |
| OQ-23 | How far ahead can a Ride Offer be posted, and should a departure time in the past be refused? | F-17 |
| OQ-24 | What happens to ride confirmations, ratings and a rider's no-show count when either student blocks the other, or an account is deleted or removed, after departure but before the confirmation or rating window closes? | CD-06 to CD-12 |

### 14.1 Questions answered in version 1.2 (team decisions, D4 Stage 2, 23 November 2026)

| ID | Question | Answer | Decision |
|---|---|---|---|
| OQ-17 | What hosting arrangements will be used for the website? | Database on MongoDB Atlas (replica set); the website runs on the team's laptop for the demo. | HD-08, HD-18 |
| OQ-21 | What time gap between two Ride Offers counts as overlapping? | Only the same departure date and time (BR-07). | HD-03 |
| OQ-23 | How far ahead can a Ride Offer be posted, and should a departure time in the past be refused? | No upper limit; a past departure time is refused (BR-07). | HD-12 |
| OQ-24 | Block, deletion or removal after departure | Historical ride kept; contact hidden; block does not stop confirmations/ratings; deletion ends open seats as Not completed, keeps given ratings as "Deleted student", and a deleted owner gets no new ratings (BR-11, BR-12, EC-36). | HD-02, HD-10, HD-11 |

### 14.2 Questions answered in version 1.1 (client-confirmed)

| ID | Question | Proposed answer | Client decisions |
|---|---|---|---|
| OQ-02 | How should the matching fields be weighted to calculate Match Score? | BR-20 to BR-22, Appendix A | CD-01 to CD-05 |
| OQ-19 | What rating scale should be used, and should users be allowed to edit their ratings or dispute them? | BR-25 to BR-27 | CD-09 to CD-11 |
| OQ-20 | Should a ride be confirmed as having happened before a rider can rate the owner, and how should no-shows be handled? | BR-23, BR-24, BR-27, Appendix B | CD-06 to CD-08, CD-12 |

## 15. Traceability: FR to Decision IDs to Goal

| Functional Requirement | Source Decision IDs | Goal |
|---|---|---|
| FR-01 | D-04, D-B12 | G1 |
| FR-02 | D-05, D-09 | G2 |
| FR-03 | D-05, D-06, D-B07, CD-01 to CD-05 | G2 |
| FR-04 | D-07, D-B13 | G3 |
| FR-05 | D-08, D-B10 | G3, G1 |
| FR-06 | D-B01, D-B07, CD-03 | G4 |
| FR-07 | D-B01, D-B02, D-B19 | G4 |
| FR-08 | D-B03, D-B19, D-B21 | G5 |
| FR-09 | D-B03, D-B07 | G5 |
| FR-10 | D-B03, D-B04, CD-08 | G5 |
| FR-11 | D-B03, CD-06 to CD-12 | G5 |
| FR-12 | D-B05 | G6 |
| FR-13 | D-B05, D-B06 | G6 |
| FR-14 | D-B18, CD-06 | G3, G4, G5, G6 |
| FR-15 | D-B10, D-B11, CD-11 | G1 |

## 16. Revision History

| Version | Date | Description |
|---|---|---|
| 0.1 (draft) | 25 October 2026 | Draft generated in chat 07 from the team's agreed decisions in chats 01 to 06. |
| 1.0 (validated) | 25 October 2026 | F-01: Clarified that Shared Expense participants can have a Connection in any category (Section 6.8 and FR-12). |
| 1.0 (validated) | 25 October 2026 | F-03: Added matching fields for each category to the Match Score glossary definition; OQ-02 remains open (Section 6.4). |
| 1.0 (validated) | 25 October 2026 | F-05: Added OQ-20 about ride confirmation and no-shows (Section 14). |
| 1.0 (validated) | 25 October 2026 | F-06: Added OQ-21 about overlapping Ride Offer departure times (Section 14). |
| 1.0 (validated) | 25 October 2026 | F-10: Clarified that accepting a roommate Connection Request does not automatically change available places (Section 6.5). |
| 1.0 (validated) | 25 October 2026 | F-12: Clarified flow roles and account types in the glossary (Section 6). |
| 1.0 (validated) | 25 October 2026 | F-13: Added OQ-22 about NFR-01 test group size and pass criteria (Section 14). |
| 1.0 (validated) | 25 October 2026 | F-16: Specified retention of removed university emails to prevent re-registration (BR-15). |
| 1.0 (validated) | 25 October 2026 | F-17: Added OQ-23 about Ride Offer scheduling boundaries (Section 14). |
| 1.0 (validated) | 25 October 2026 | H-01: Aligned FR-07 source decision IDs in Section 7 with Section 15 by adding D-B19. |
| 1.1 | 11 November 2026 | Change 1: Fixed the Match Score calculation: weights, matching rules, missing-data handling and tie-breaking for each category, with worked examples (Section 6.4, FR-03, FR-06, BR-20 to BR-22, EC-27 to EC-29, AC-FR03-1, AC-FR03-4 to AC-FR03-6, AC-FR06-4, Appendix A). Answers OQ-02. |
| 1.1 | 11 November 2026 | Change 2: Defined ride completion and no-show handling before rating eligibility, and fixed the rating scale, correction and dispute rules, so departure time alone no longer makes a rider eligible (Sections 5.2, 6.9 to 6.12, FR-11, FR-14, FR-15, BR-19, BR-23 to BR-27, EC-17, EC-18, EC-30 to EC-35, AC-FR11-1 to AC-FR11-9, AC-FR15-4, AC-FR15-5, Appendix B). Answers OQ-19 and OQ-20; adds OQ-24. |
| 1.1 | 11 November 2026 | Both changes rest on decisions CD-01 to CD-12, which the client confirmed (A-05, Appendix C). |
| 1.9 | 25 November 2026 | D4 wave 2 (HD-43, HD-44): D-25 landing page (S23); D-26 Why this match breakdown (S24); D-27 Profile strength and tips (S25); D-28 Trust badges (S26); D-29 Settle-up per person (S27); D-30 Home dashboard (S28); D-31 Admin charts (S30); D-32 Room listing details and filters (S31); D-33 Saved searches and alerts (S32); D-34 Return trip and recurring commute (S33); D-35 Best fit room sort (S34); D-36 Group roommate matching (S35). Further wave-2 entries are added here as each slice is built. |
| 1.8 | 25 November 2026 | D4 Stage 4 (test phase and batch review): D-23 paged result lists (HD-39, slice S21) and D-24 admin overview of platform activity, counts only (HD-40, slice S22). |
| 1.7 | 23 November 2026 | D4 Stage 4 (S19 review): D-22 name search in match results (HD-36). |
| 1.6 | 23 November 2026 | D4 Stage 4 (S07 review): Appendix D adds D-20 (Blocked list, unblock, block again) and D-21 (remove a Connection), HD-35. |
| 1.5 | 23 November 2026 | D4 Stage 4 (S02 review): D-12 revised: optional profile photo is now provided (HD-28). |
| 1.4 | 23 November 2026 | D4 Stage 2: Appendix D extended with D-15 to D-19 (HD-26): remaining open questions settled in the simplest way to build; OQ-12, OQ-13, OQ-14, OQ-15 confirmed as team decisions; OQ-01, 03 to 11, 16, 18 settled as "not provided / default behaviour". Section 14 now has no open question that blocks implementation. |
| 1.3 | 23 November 2026 | D4 Stage 2: added Appendix D (implementation decisions D-01 to D-12 from the context review, approved by the team as HD-22): gender field, required profile fields, input limits, whole-rupee splits and payer share, timezone, admin account, roommate request origin, pending-request pair rule, mutual seat contact, re-registration after self-deletion, no photo, NFR-01 test group. Where Appendix D is more specific than an earlier section, Appendix D applies. |
| 1.2 | 23 November 2026 | D4 Stage 2: applied team decisions. BR-07 defines overlap as the same departure date and time and refuses past departures (OQ-21, OQ-23). BR-11, BR-12 and new EC-36 define block/deletion/removal after departure (OQ-24). OQ-17 answered (Atlas + local run). Section 14 updated. Evidence: `evidence/stage2-validate-plan/`. |

## Appendix A — Match Score Worked Examples

In every table, E = evening, M = morning. "Shared ÷ combined" is the similarity from BR-20. The checks were also run in a small reference script that reproduces every number below.

### A.1 Friend category (normal case)

Searching student: interests Coding, Cricket, Music, Hiking; available Mon-E, Wed-E, Fri-E, Sat-M. Weights: interests 70, availability 30.

| Student | Interests | Availability | Interests points | Availability points | Raw score | Shown |
|---|---|---|---|---|---|---|
| Daniyal (Music, Hiking, Art, Coding, Cricket; Mon-E, Wed-E, Fri-E, Sat-M) | 4 ÷ 5 = 0.80 | 4 ÷ 4 = 1.00 | 56.0 | 30.0 | 86.0 | 86% |
| Hira (Music, Hiking, Coding, Cricket; Tue-E, Thu-E) | 4 ÷ 4 = 1.00 | 0 ÷ 6 = 0.00 | 70.0 | 0.0 | 70.0 | 70% |
| Sana (Coding, Music; Mon-E, Fri-E) | 2 ÷ 4 = 0.50 | 2 ÷ 4 = 0.50 | 35.0 | 15.0 | 50.0 | 50% |
| Bilal (Coding, Cricket, Gaming; Mon-E, Wed-E, Sun-E) | 2 ÷ 5 = 0.40 | 2 ÷ 5 = 0.40 | 28.0 | 12.0 | 40.0 | 40% |
| Kamran (Coding; Mon-E, Wed-E, Fri-E) | 1 ÷ 4 = 0.25 | 3 ÷ 4 = 0.75 | 17.5 | 22.5 | 40.0 | 40% |

**Order:** Daniyal, Hira, Sana, Bilal, Kamran. Bilal and Kamran are tied at 40. Interests is compared first (28.0 against 17.5), so Bilal is listed first.

### A.2 Study partner category (normal case with a tie)

Searching student: BSSE, semester 3, group study, available Mon-E to Thu-E. Weights: study habits 35, availability 30, degree 20, semester 15.

| Student | Degree | Semester | Study habits | Availability | Raw score | Shown |
|---|---|---|---|---|---|---|
| Usman (BSSE, 3, group, Mon-E to Thu-E) | same: 20.0 | same: 15.0 | same: 35.0 | 4 ÷ 4: 30.0 | 100.0 | 100% |
| Mariam (BSSE, 4, group, Mon-E, Tue-E, Wed-E) | same: 20.0 | differ by 1: 7.5 | same: 35.0 | 3 ÷ 4: 22.5 | 85.0 | 85% |
| Rayan (BSSE, 3, group, Mon-E, Tue-E) | same: 20.0 | same: 15.0 | same: 35.0 | 2 ÷ 4: 15.0 | 85.0 | 85% |
| Ali (BSCS, 3, group, Mon-E to Thu-E) | different: 0.0 | same: 15.0 | same: 35.0 | 4 ÷ 4: 30.0 | 80.0 | 80% |
| Sara (BSSE, 6, solo, Mon-E to Thu-E) | same: 20.0 | differ by 3: 0.0 | different: 0.0 | 4 ÷ 4: 30.0 | 50.0 | 50% |

**Order:** Usman, Mariam, Rayan, Ali, Sara. Mariam and Rayan are tied at 85. Study habits is equal (35.0 each), so availability decides (22.5 against 15.0) and Mariam is first.

### A.3 Roommate category (boundary case: exact half, tie and missing data)

Searching student: budget PKR 15,000, location H-12, cleanliness 4, sleeps Early, does not smoke. Weights: location 25, budget 25, cleanliness 20, sleep habits 15, smoking 15.

| Student | Location | Budget | Cleanliness | Sleep habits | Smoking | Raw score | Shown |
|---|---|---|---|---|---|---|---|
| Farah (12,000; H-12; 5; Early; No) | same: 25.0 | 12 ÷ 15 = 0.80: 20.0 | 1 apart: 15.0 | same: 15.0 | same: 15.0 | 90.0 | 90% |
| Hamza (15,000; H-12; 4; Early; Yes) | same: 25.0 | same: 25.0 | same: 20.0 | same: 15.0 | different: 0.0 | 85.0 | 85% |
| Nida (15,000; H-12; 2; Flexible; Yes) | same: 25.0 | same: 25.0 | 2 apart: 10.0 | next to: 7.5 | different: 0.0 | 67.5 | 68% |
| Omar (15,000; G-13; 4; Flexible; No) | different: 0.0 | same: 25.0 | same: 20.0 | next to: 7.5 | same: 15.0 | 67.5 | 68% |
| Laiba (10,000; H-12; 2; Late; No) | same: 25.0 | 10 ÷ 15 = 0.6667: 16.667 | 2 apart: 10.0 | Early–Late: 0.0 | same: 15.0 | 66.667 | 67% |
| Rida (15,000; H-12; cleanliness not filled in; Early; No) | not listed (BR-21) | | | | | | |

**Order:** Farah, Hamza, Nida, Omar, Laiba. Rida is not listed. Nida and Omar both score exactly 67.5, which rounds up to 68. Location is compared first (25.0 against 0.0), so Nida is above Omar even though Omar registered earlier; registration date is only the last tie-break.

### A.4 Room Listing search with a missing score

A seeker with completed roommate fields sees two listings within the filters. The lister who scores 85% is shown first. The lister who has not filled in the roommate fields is shown second with "Match Score not available" and can still receive a roommate Connection Request (AC-FR06-4).

## Appendix B — Ride Completion and Rating Walk-throughs

The ride departs on Saturday 14 November 2026 at 08:00. Zoya's Seat Request was accepted before departure. The 48-hour confirmation window closes on Monday 16 November at 08:00.

### B.1 Normal case: both confirm, rate, correct once

| Time | Event | Result |
|---|---|---|
| Sat 08:00 | Departure time passes | Owner and Zoya are notified; the window opens |
| Sat 10:00 | Owner marks Zoya "Rode" | Saved; seat still waiting for Zoya |
| Sat 11:00 | Zoya marks "I rode" | Seat Completed; rating window open until Sat 21 Nov 11:00 |
| Sat 12:00 | Zoya rates the owner 5 stars | Saved to the owner's profile |
| Sun 04:00 | Zoya changes the rating to 4 stars | Accepted as the one correction (16 hours after rating); the owner has one 4-star rating from this ride |
| Sun 05:00 | Zoya tries to change it to 3 stars | Refused: only one correction |

### B.2 Failure case: the owner never confirms

| Time | Event | Result |
|---|---|---|
| Sat 08:00 | Departure time passes | Both notified; the window opens |
| Sat 09:00 | Zoya marks "I rode" | Saved |
| Sun 08:00 | 24 hours after departure | Reminder sent to the owner |
| Mon 08:00 | Window closes; the owner never marked | Seat Not completed; Zoya is told the ride could not be confirmed |
| Mon 09:00 | Zoya tries to rate | Refused: the seat is not Completed. Nothing is recorded against either student |

Under the earlier rule, Zoya could have rated from Saturday 08:00 because the departure time had passed.

### B.3 Boundary and other cases

| Case | What happens | Outcome |
|---|---|---|
| 48-hour edge | Owner marks "Rode" exactly 48 hours after departure; Zoya tries one second later | Owner's mark accepted; Zoya's refused; seat Not completed |
| Marks disagree | Zoya "I rode", owner "No-show", neither changes | Disputed at 48 hours; goes to the admin |
| Owner corrects a mistake | Same marks; owner changes to "Rode" 30 hours after departure | Seat Completed |
| Rider no-show | Zoya marks "I did not ride" | No-show; no rating; her no-show count rises by 1 |
| Seat cancelled before departure | Zoya cancelled her seat on Friday | Not asked to confirm; no rating |
| Owner does not turn up | Zoya marks "The owner did not show"; owner silent | Not completed; Zoya is offered a Report; no rating |

## Appendix C — Client Confirmation Log

All twelve decisions were reported by the team on 11 November 2026 as confirmed by the client, Samia Ali, with the values shown below. The confirmation channel and her exact reply are not recorded in this log; add them here if the team wants an audit trail. If any value later changes, update this log and the requirements that cite it.

| ID | Question to client | Decision proposed | Requirements affected | Status |
|---|---|---|---|---|
| CD-01 | Q1 | Weights: friend 70/30; study partner 35/30/20/15; roommate 25/25/20/15/15 | BR-20 | Confirmed |
| CD-02 | Q2 | Overlap-based similarity for interests and availability; closeness rules for semester, budget, cleanliness and sleep habits; exact match for the rest | BR-20 | Confirmed |
| CD-03 | Q3 | A student missing a field gets no results; a candidate missing a field is not listed; Room Listings stay visible, show "Match Score not available" and come last; Room Listings are ordered by Match Score | BR-21, FR-06 | Confirmed |
| CD-04 | Q2 | Score is a whole percent from 0 to 100, rounded half up, with no minimum score hidden | BR-20 | Confirmed |
| CD-05 | Q4 | Tie-break: displayed score, then field by field in weight order, then same university, then earlier registration | BR-22 | Confirmed |
| CD-06 | Q5 | A ride counts only when owner and rider both confirm within 48 hours after departure; departure time alone never completes it; an unanswered ride is Not completed | BR-19, BR-23 | Confirmed |
| CD-07 | Q5 | Outcomes Completed, No-show, Disputed and Not completed as in the BR-23 table | BR-23 | Confirmed |
| CD-08 | Q6 | No-shows are recorded and the count is shown to owners reviewing Seat Requests; no automatic penalty | BR-24, FR-10 | Confirmed |
| CD-09 | Q7 | Ratings are 1 to 5 whole stars, no comment; average shown only from three ratings; owner sees ratings per ride without rider names | BR-25 | Confirmed |
| CD-10 | Q7 | Rating window 7 days from completion; one correction within 24 hours | BR-26 | Confirmed |
| CD-11 | Q8 | Conflicts go to the admin; owner can challenge a rating only on two factual grounds within 7 days; admin keeps or removes; rating counts during review | BR-27, FR-15 | Confirmed |
| CD-12 | Q6 | An owner who does not turn up is handled by a Report, with no count kept for owners | BR-24 | Confirmed |

## Appendix D — D4 Implementation Decisions (v1.3)

Approved by the team on 23 November 2026 (HD-22) from the Stage 2 context review (`evidence/stage2-validate-plan/context-review-2026-11-23.md`, items B1–B16, C2, D1). These fill gaps the earlier sections leave open. Where this appendix is more specific than an earlier section, this appendix applies.

| ID | Topic | Decision | Refines |
|---|---|---|---|
| D-01 | Gender | Every profile has a required **gender** (Female or Male), editable like other non-fixed fields. It is used only for the same-gender limit and is not shown as a filter otherwise. | BR-14, FR-02 |
| D-02 | Required profile fields | A profile can be saved with name, gender, degree, semester and contact number. Interests, availability, study habits and roommate fields are optional at save time; BR-21 decides per category whether a student can search or be listed. | FR-02, AC-FR02-1, BR-21 |
| D-03 | Option lists and input limits | As in `docs/design/option-lists.md` (semester 1–8; budget and rent share PKR 1,000–200,000; places 1–10; seats offered 1–6; Shared Expense total PKR 1–1,000,000 in whole rupees; name 2–60 characters; password at least 8 characters; contact number 11 digits starting 03; report reason 10–500 characters). Values live in central configuration. | A-06 |
| D-04 | Shared Expense amounts | Amounts are whole rupees. An equal split gives each share the total divided by the number of participants, rounded down, and the payer's share takes the remainder. | FR-12, AC-FR12-1 |
| D-05 | Payer's own share | The payer's own share is shown but counts as paid from creation. An expense is settled when every other participant's share is paid. "Unpaid shares" in FR-13 and AC-FR13-2 means the other participants' shares. | FR-13, AC-FR13-2 |
| D-06 | Time zone | Times are stored in UTC and shown, entered and filtered (ride date) in Pakistan time (Asia/Karachi). | FR-08, FR-09, BR-07 |
| D-07 | Admin account and duplicate emails | The single admin account is created at start-up from deployment settings. Registration refuses any email that already belongs to an account (student or admin). The admin signs in on the same sign-in page. | FR-01, FR-15, 5.2 |
| D-08 | Roommate request origin | A roommate Connection Request sent from a Room Listing records that listing. Marking the listing filled cancels only pending requests that record it. | BR-06, AC-FR07-2 |
| D-09 | One pending request per pair | "Per pair" means per unordered pair: A→B and B→A in the same category cannot both be pending. A request is also refused when a Connection in that category already exists or either student has blocked the other. | BR-03, EC-05 |
| D-10 | Contact on an accepted seat | Contact visibility on an accepted, non-cancelled Seat Request is mutual: rider and owner see each other's contact details. | NFR-03, AC-FR10-1 |
| D-11 | Re-registration | A student who deleted their own account may register again with the same email as a new account. Only admin-removed emails are refused (BR-15). | BR-15, OQ-10 (partly) |
| D-12 | Profile photo (revised 23 Nov 2026, HD-28) | Optional photo: JPEG, PNG or WebP, cropped to a square and resized in the browser, at most 200 KB, stored with the profile. The student can change or remove it at any time. Other students see it only where they may see the profile. (Originally "not provided"; changed after the S02 client-side review.) | 11.2, FR-02 |
| D-13 | NFR-01 test group | Three first-time users; NFR-01 passes when all three finish within 10 minutes. | NFR-01, OQ-22 |
| D-14 | Sign-in session | After verification, students and the admin sign in with email and password; the session is held in an httpOnly, SameSite=Strict cookie, not in browser storage. | OQ-14 (assumption), NFR-03 |
| D-15 | Sign-in and verification values (OQ-12, OQ-14) | Confirmed as team decisions: sign-in with email and password after code verification; one-time code is 6 digits, valid 10 minutes; after 5 wrong attempts a new code is required; a new code can be requested 60 seconds after the previous one. | FR-01, EC-01 |
| D-16 | Scale and email use (OQ-13, OQ-15) | Designed and tested for project scale (hundreds of students, tens at the same time). Email is sent only for the one-time code and the account-removal notice; every other notification is in-app. | NFR-02, FR-14 |
| D-17 | Features not provided (OQ-01, OQ-05, OQ-06, OQ-08, OQ-09, OQ-11, OQ-16) | No registration without a university email; account removal is the admin's judgement with no appeal; no profile hiding; no payment reminders; no expense-disagreement flag; no temporary suspension; nothing special when a Shared Expense participant is unreachable (the payer still marks shares). | Section 14 |
| D-18 | Default behaviours (OQ-03, OQ-04, OQ-07) | Pending Connection Requests never expire. A student may send a new request after a rejection (no rule forbids it once nothing is pending). Room Listings are never removed automatically after the move-in date. | FR-04, FR-07 |
| D-19 | Data retention (OQ-10, OQ-18) | On account deletion or removal, everything listed in BR-12 is permanently deleted at once (no retention period). Kept: Shared Expenses ("Deleted student"), ratings already given ("Deleted student"), departed ride records (EC-36), removed emails (BR-15) and Report records. A Report keeps the reporter's written reason only; no copy of the reported content is stored, and the admin sees the reported student's current profile, listings and rides. | BR-12, BR-17, EC-08 |
| D-20 | Blocked list and unblock (HD-35, reverses HD-33) | A student sees the students **they** blocked (name and university only — never contact details or photo) and can unblock them. Unblocking makes the two visible to each other again but does **not** restore the Connection or the cancelled requests removed by the block; they must connect again. A student can block the same person again later. Only the blocker can undo their own block; if both blocked each other, each block must be undone separately. No one is notified. | BR-05, FR-05 |
| D-21 | Remove a Connection ("unfriend", HD-35) | Either student can remove a Connection in one category (friend, study partner or roommate) at any time. Contact details stop being visible immediately if no other Connection or accepted seat remains; other categories stay. No one is notified. A new request can be sent afterwards. Shared Expenses already recorded are not affected (like BR-11). | FR-04, BR-04, NFR-03 |
| D-22 | Search matches by name (HD-36) | In any match category the student can type part of a name to narrow the results. It is a filter like degree and semester: applied before ranking, never changes a score, never shows students who would not otherwise be listed (BR-21, blocks). 1–60 characters, case-insensitive. | FR-03 |
| D-23 | Result lists are paged (HD-39) | Long lists are shown 10 per page with page numbers and a "Showing 1–10 of N" summary. Match results, Room Listing search and Ride Offer search are ranked in full on the server first and then one page is returned, so the order of BR-22 is the same across pages and no score changes. A page number that is not a whole number ≥ 1 is refused; a page past the end shows the last page. Personal lists (Connections, Shared Expenses, notifications, own rides, admin queues) use the same page control. The page size is a named configuration value. | FR-03, FR-06, FR-09, NFR-02 |
| D-24 | Admin overview of platform activity (HD-40) | The admin sees platform totals (students by status and university, Connections per category, pending requests, Room Listings, Ride Offers and seats, Shared Expenses, open Reports and Ride Disputes) and a searchable, paged list of students with each student's own counts (Connections per category, requests, listing, rides, seats, no-shows, rating, bills, reports, blocks). Counts only: the admin does not see who is connected to whom or who owes whom, and contact details, rater identity and reporter identity are never shown through this view. Only the admin can open it. | FR-15, BR-25, NFR-03 |
| D-25 | Landing page for signed-out visitors (HD-43, slice S23) | A signed-out visitor who opens the site sees a landing page that explains the platform (the three universities, what students can do, how verification and contact sharing work, the safety promise) with links to register and sign in. It is static: it shows no student data and no live platform numbers, and it adds no public API. Signed-in students and the admin still go straight to their home page. | FR-01, NFR-03, NFR-04 |
| D-26 | "Why this match" breakdown (HD-43, slice S24) | Every match result and every scored Room Listing can be opened to show how its Match Score is made: one line per field of the category with how similar the two students are on that field (0–100 %) and the points it adds out of its weight. The numbers come from the same engine and exact values as the score (rounded half-up per field for display); they never change the score, the order (BR-22) or which students are listed. Listings without a score (BR-21.3) show no breakdown. | FR-03, FR-06, BR-20, BR-22 |
| D-27 | Profile strength and tips (HD-43, slice S25) | A student's own profile shows a strength ring: the share of the matching fields of all three categories (BR-21) plus the optional photo that are filled, as a whole percent rounded half-up. Under it, tips name exactly which fields are missing for each category ("Add budget and smoking to unlock roommate matches") and suggest a photo if there is none. It is calculated by the server from the BR-21 field lists, is visible only to the student themselves, and changes nothing about matching. | FR-02, FR-03, BR-21 |
| D-28 | Trust badges (HD-43, HD-44 Q2, slice S26) | A student's profile (their own and as seen by others) shows badges built only from information the PRD already allows: "Verified <university> student", "Member since <month year>", the ride-owner rating exactly as BR-25 shows it ("New driver · n ratings" below three, then the average), and the number of rides they completed as owner or rider. The no-show count stays visible only where BR-24 allows it, and dispute counts are never shown. Badges are shown only to students allowed to see the profile. | FR-02, FR-11, BR-24, BR-25, NFR-03 |
| D-29 | Settle-up per person (HD-43, slice S27) | The Shared Expenses page shows, for each other student, what they still owe you and what you still owe them across all open expenses, as one net amount with the number of bills; students who deleted their account are grouped as one "Deleted student" line (BR-16). Totals "You owe" and "Owed to you" use the same server calculation. It is read-only: shares are still marked paid one by one by the payer (BR-10), and no money moves through the platform (NG4). | FR-13, BR-10, BR-16, NG4 |
| D-30 | Home dashboard (HD-43, slice S28) | After signing in, a student lands on a Home page that brings together what other pages already show: requests waiting, new notifications, money owed to and by them (D-29), profile strength (D-27), the top three friend matches, and their next upcoming ride as driver or rider. It shows nothing new and decides nothing: every number comes from the same server responses as the full pages, and each part links to its page. A newly verified student without a profile still goes straight to profile creation. | FR-02 … FR-14 (display), NFR-01 |
| D-31 | Admin charts (HD-43, slice S30) | The admin Overview adds simple charts above the numbers: new student accounts per day for the last 14 days (Pakistan time), verified students by university, Connections by type and ride seat outcomes. They show counts only, like D-24 — never who is connected to whom — and only the admin can see them. The number of days is a named configuration value. | FR-15, D-24 |
| D-32 | Room listing details (HD-43, HD-44 Q3, slice S31) | A Room Listing may list amenities from a fixed list (furnished, AC, Wi-Fi, gas, parking, attached bath, kitchen, laundry) and say who can apply: "Anyone" (default), "Girls only" or "Boys only". Seekers can filter search to listings that have all chosen amenities. A girls-only or boys-only listing is hidden from students of the other gender, and a roommate request to it from them is refused; a seeker without a profile sees only "Anyone" listings. This adds to BR-14 (the seeker's own same-gender limit), which is unchanged. The lists are central configuration. | FR-06, FR-07, BR-14, D-01 |
| D-33 | Saved searches with in-app alerts (HD-43, HD-44 Q7, slice S32) | A student can save a Room Listing search (budget, area, amenities, same-gender) or a Ride Offer search (destination, optional date, same-gender), up to five of each, and delete them. When a new listing or ride matching a saved search is created, the student gets one in-app notification, written together with the new listing or ride. Alerts follow the same visibility rules as search: no alerts about blocked students, girls/boys-only listings only to that gender (D-32), the same-gender choice is respected. Edits do not re-alert. Saved searches are deleted with the account. No email or push (D-16, ADR-004). | FR-06, FR-09, FR-14, BR-12, BR-14 |
| D-34 | Return trip and repeating rides (HD-43, HD-44 Q4, slice S33) | An owner can offer the return trip of an upcoming ride in one step (start and destination swapped, then a new date and time). When offering a ride, the owner can repeat it on chosen weekdays for 1 to 4 weeks from the first date. Each day becomes a separate Ride Offer with its own seats, completion and ratings. Days that clash with one of the owner's active rides (BR-07) or are already past (HD-12) are skipped and listed; the rest are created together. The maximum number of weeks is a named configuration value. | FR-08, BR-07, HD-12 |
| D-35 | Optional "Best fit" order for Room Listings (HD-43, HD-44 Q5, slice S34) | Room Listing search keeps the FR-06 order by default (Match Score, BR-22 tie-breaks, listings without a score last). A seeker may choose "Best fit" instead: Best fit = 70 % of the Match Score + 20 points for budget fit (full when the rent is within the search budget, or within the seeker's own roommate budget if no budget filter is set; falling to 0 at double the budget) + 10 points for move-in (full within 14 days, 0 from 90 days), calculated in the Match Score engine with exact values and rounded half-up; equal values keep the BR-22 order. Each listing shows its Best fit and the three parts. The Match Score itself is unchanged; listings without a Match Score have no Best fit and stay last. Weights and day limits are named configuration values. | FR-06, BR-20, BR-21.3, BR-22 |
| D-36 | Suggested roommate groups of three (HD-43, HD-44 Q6, slice S35) | In roommate matching a student can open "Suggested groups": pairs of two other students who match them and each other. Candidates are the student's top roommate matches (same rules as roommate search: complete profiles only (BR-21), optional same-gender limit (BR-14), no blocked students); two candidates are only paired if neither has blocked the other. The three pair scores come from the Match Score engine and the group score is the lowest of the three (a group is only as strong as its weakest pair); groups are ordered by that score, then by the total. It only suggests: Connection Requests are still sent one by one (FR-04). The number of candidates and groups shown are configuration values. | FR-03, FR-04, BR-14, BR-20, BR-21, BR-05 |
