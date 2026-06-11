# Course List Tests

Course List tests are separated by purpose:

- `functional`: page-level Course List behavior such as add/edit, filters, active/inactive, print, import, validation, pagination, and sorting.
- `e2e`: full Course List journeys, such as adding a course and continuing through Semester Course List and Course wise Student & Faculty.

Run Course List functional tests:

```bash
npm run test:course-list:functional
```

Run Course List E2E tests:

```bash
npm run test:course-list:e2e
```

Run functional and E2E Course List tests together:

```bash
npm run test:course-list
```

Run together in headed Chromium:

```bash
npm run test:course-list:headed
```

Run a single spec:

```bash
npx playwright test tests/academic-planning/course-list/functional/add-edit-course.spec.js --project=chromium --headed
```
