# TODO - OmniShelf AI roadmap (Week 1 checkpoint)

- [x] Fix new Clerk users redirect to `/onboarding` (instead of always `/marketplace`)
  - [x] Update `src/app/page.tsx` logic to:
    - if Clerk `userId` exists:
      - fetch `users` row + join `merchants`
      - if no merchant -> redirect `/onboarding`
      - else if `merchants.kycStatus === 'APPROVED'` -> redirect `/marketplace`
      - else -> redirect `/onboarding`
- [ ] Verify build/typecheck
- [ ] Commit changes
- [ ] Push to `origin` `main`
