# Postly

People share short public posts, follow writers they know and return to conversations when someone responds. Home is personal and chronological. A shared link works for anyone.

## Access and identity

| Who | What they can do |
| --- | --- |
| Anyone with a link | Read a named profile, a post and its replies, including aggregate like counts. |
| Signed-in member | Use Home, open their own notifications, publish, reply, like and follow other people. |
| Owner | Edit their own profile and manage their own posts and replies. Owning a conversation gives no control over other people's replies. |

- Anyone can sign up. A username has 3–20 English letters, digits or underscores. Trim it and ignore case for uniqueness and sign-in. A password has 8–64 characters and cannot be all whitespace.
- Ask for a display name (1–50 characters after trimming) and an optional bio (up to 160 characters). Show field errors, explain a taken username and keep non-password input. For invalid credentials, use the same message for either mistake, keep the username and clear the password.
- Sign in with username and password. Signing up also starts a session. Open Home by default. When access requires sign-in or someone joins from a shared link, explain why and return them to that Postly page. Signing out ends the session, including after Back or refresh.
- Show whose profile this is, their avatar, name, username, bio, follower and following counts and original posts. Owners can change their name, clear or edit their bio and replace their avatar. Show saved identity changes consistently wherever that identity appears.
- Accept a still JPEG or PNG up to 5 MB, 256–4096 pixels on each side. Respect orientation, center the square crop and remove metadata. Fall back to initials if the image is missing or fails. Preview the selected image before saving. Save the avatar and text together. A failed upload leaves the previous profile intact and keeps the draft available for retry.

## From a first visit to a personal feed

- A new member can write a first post or open a known username and follow that person from their profile. Selecting an author's name or avatar also opens their profile. Never offer self-follow.
- Home shows original posts by the member and people they follow, newest first by publication time. Follow and unfollow update counts and feed membership. With no follows, keep the member’s own posts and explain how to add other writers.
- When a profile has no posts, tell visitors and give its owner a way to publish. Distinguish an empty feed from a failed load or the end of a list.

## Publishing and conversations

- Posts and replies are public, nonblank text of up to 280 characters. Make visibility and remaining space clear before publishing. Show a successful post on Home and its author's profile, or a reply under its parent, immediately.
- Show the author, publication time, text, edited status, like count and the member's own like state. Members can change their like on any available post or reply. There is no public list of likers. Repeating a like or follow cannot inflate counts.
- Only the author can edit or confirm deletion, wherever their content appears. Edits have no deadline or count limit and preserve the original order. A deleted item cannot be edited, liked or replied to.
- A permalink opens a post and its direct replies. A deleted reply leaves an inert placeholder without its text or identity. If a parent disappears, keep the remaining replies readable at the same link and explain why replying is unavailable. A missing post without a conversation has a clear way back.

## Returning and recovering

- A new follow, like or reply from another person identifies the actor in the recipient's private notifications. Never notify someone about their own actions. Opening the list leaves unread items alone. Opening an item leads to the relevant profile or conversation, or explains that it is gone. Only that item becomes read.
- Home, profiles and conversations load older items as the reader reaches the end. Preserve the reader’s place, order and previously loaded items across new activity and retries. Avoid duplicates and make the end clear.
- Show progress, prevent duplicate submissions and make failures actionable. Keep drafts and loaded content on failure. Offer retry where the failure occurred. All core journeys work on a narrow phone and desktop, by keyboard, with visible focus, labeled controls and feedback that does not depend on color.

## How to judge the experience

These are usability targets, not measured results.

- At least 90% of new testers publish within three minutes. At least 90% complete the sign-in, Home, profile and posting journey on each screen size.
- At least 90% identify their own profile within five seconds, update their profile unaided on the first attempt and reach the intended notification destination on the first attempt. Measure each task separately.
- At least 95% of valid replies appear without restarting. Test two additional pages per list without loss or duplication. Ownership and private access checks have zero exceptions.

## Outside current scope

Full search, recommendations, trends, hashtags, reposts, direct messages, post attachments, email or push notifications, password recovery and moderation tools are separate product decisions.
