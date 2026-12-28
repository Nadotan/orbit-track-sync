# Roadmap

- [x] Soften dark mode with neutral charcoal surfaces and restrained purple accents.
- [x] Add a dismissible notification-enable popup for non-mentor members using existing device registration checks.
- [x] Verify notification popup states, mentor exclusion, and the updated dark palette: signed-in desktop/mobile checks passed with simulated device permissions; all 36 tests passed. No real push registration or notification was sent.

- [x] Fix attendance truncation beyond the service row limit for Meetings and admin reports, preserving access permissions.
- [x] Verify complete attendance loading: eight regression tests passed; signed-in desktop and mobile checks show attendee names. Onboarding was skipped only in the test browser, without changing account data.

- [x] Move the more-below cue from Calendar to Meetings and scroll to the next hidden meeting card.
- [x] Verify the Meetings cue in a signed-in mobile browser; the more-below button appears when meeting cards are below the screen.

- [x] Make calendar event creation faster with a prominent create button, day shortcuts, and duration presets.
- [x] Keep calendar day cells scrollable; the more-below arrow belongs on Meetings, not Calendar.
- [ ] Verify calendar creation on desktop and mobile; 14 calendar tests and the build pass, but signed-in browser accounts redirect to onboarding.

- [x] Add password reset request and public recovery screens.
- [x] Verify recovery validation, request errors, and password updates: seven unit tests and five browser checks passed with mocked auth; live inbox delivery was not tested and no member password was changed.

- [x] Inspect running usage and redundant background requests.
- [x] Reduce unnecessary requests without changing app behavior or reminder timing.
- [x] Test the optimized flows and document measurement limits: 12 tests passed; signed-in Meetings refresh reused avatar URLs; credit savings require post-publish usage comparison. Schedules and instance size unchanged.

- [x] Add shared, hideable calendars and calendar events.
- [x] Restrict calendar changes to team leads, mentors, and admins; connect events to meetings.
- [x] Verify calendar permissions and the calendar-to-meeting flow.

- [x] Trace push registration and delivery health.
- [x] Trace tagged-user notification paths.
- [x] Add missing phone pushes for task and Clock mentions.
- [x] Verify overdue, meeting, RSVP, Clock, poll, workshop, and admin push paths.
- [x] Validate the app and notification sweep after fixes.

- [x] Remove the optional workshop alert toggle and notify every member on opening.
- [x] Verify workshop notification recipients and retired preferences: nine tests passed; signed-in profile inspection was redirected to onboarding; no live broadcast sent.
