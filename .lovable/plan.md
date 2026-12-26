# Compact What We Shop on mobile

## Recommendation
Use a two-column grid of compact photo tiles on phones. Keep all five categories visible without requiring sideways swipes or expanding a list.

The current phone layout stacks five 420px-high cards, using about 2,180px for the cards and their gaps alone. This explains the scrolling shown in your screenshot.

## Proposed layout
- Show the first four categories in two rows of two tiles, approximately 150–165px tall each.
- Show Anything Else as a shorter full-width tile beneath them, approximately 100–110px tall.
- Keep the existing photos, navy overlays, category names and orange arrows.
- Use smaller icons and readable titles that can wrap to two lines. Remove the descriptions and repeated Shop Now text from the phone tiles only.
- Make each phone tile a single large tap target, retaining the existing sign-up or Place Order destination.
- Reduce the space around the section heading and make its decorative bag and lines smaller on phones. Keep the existing introductory sentence.
- Arrange the four benefits below the categories in a compact two-column layout on phones, retaining their wording.

The category area should shrink to roughly 420–460px, around 80% less vertical space. The entire section will still need some scrolling on smaller phones, but visitors can scan every category much faster.

## Other options considered
- **Compact horizontal rows:** a small photo beside each title. Very readable on narrow phones, but five rows take more height than the recommended grid.
- **Swipeable cards:** visually spacious, but hide categories until visitors swipe. Not recommended when the goal is to help visitors discover all shopping options quickly.

## Scope
Phone layout only, below the existing 640px breakpoint. Keep the tablet and desktop layouts, all category wording, existing images and navigation behavior unchanged. No tracking, pricing or order-flow changes.

## Technical details
Update the shopping section in Home and its shopping-specific styles. Use the existing semantic color tokens and image assets. Preserve lazy image loading and accessible category action names; do not nest interactive controls inside the new tile links.

## Checks after approval
- Check 320px, 375px and 430px phone widths for readable titles, usable tap targets and no horizontal overflow.
- Check that the floating contact buttons do not prevent category selection.
- Exercise category navigation for signed-out and signed-in customers.
- Compare tablet and desktop layouts to confirm they remain unchanged.
- Check the latest build results before reporting completion.

## Approval
Approve the recommended compact two-column photo grid before any app changes are made.