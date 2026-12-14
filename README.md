# cold-in-berlin
Code for the Cold in Berlin website

The homepage includes the album shop, Watch gallery and Songkick live dates, with in-page
navigation. The standalone shop and live pages remain available.
Both album sections include The Body Is The Wound E.P. The full shop also
features the Wounds T-shirt, Wounds Patch, Arms Control T-shirt and Wounds Tote
Bag, with links to their Bandcamp listings for options and current availability.
All ticket landing pages use `noindex, nofollow` robots metadata.
Every page's copyright footer is fixed at Cold in Berlin 2027.
The homepage navigation overlays the hero transparently at the top and becomes
solid when scrolling; standalone pages keep the solid navigation.
Songkick uses the site's Rajdhani font through its supported font-family option,
plus explicit font sizing, weight, dark background, text and button colours
rather than inheriting styles from the surrounding page.

Press reviews have been replaced by the homepage testimonial quotes.
The old press URL redirects to `index.html#quotes`. Every page uses the Wounds
cover as its favicon.

The Comfort of Loss and Dust uses its local album cover above an artwork-free
player: Bandcamp otherwise displays the featured track's separate artwork.
Its compact player has an explicit 42px height so cached square-player styles
cannot create an empty panel beneath the controls.

The hero uses a muted, looping YouTube background with a pause control. A minimal
loading screen hides the homepage while the video starts. It shows only
Cold in Berlin, Loading, and two clipped hands from the Wounds artwork moving in
from opposite sides. The artwork is preloaded and the hands ease in quickly
from just outside view, settling at the artwork's horizontal positions with the
right hand slightly lower. This is a fixed four-second animation, not a download
percentage. When the hands meet, the homepage appears if the video is playing.
Otherwise they hold for up to three more seconds: playback during that window
reveals the video immediately, or the seven-second deadline reveals the static
photo and prevents a late switch to video. API/playback failures retain the same
four-second animation and three-second hold before the static fallback.
The loader fades away over 350ms to soften the reveal, with the hands staying
in their final positions; this does not change the loading timers.
Reduced-motion and
JavaScript-disabled visitors see the static homepage immediately, without a loader.
The hero script runs in the head to activate loading before the homepage paints.
Run its focused loading/fallback checks with `node --test hero-video.test.js`.

The Watch section contains six official videos with a large featured player,
previous/next controls and thumbnail selection. Videos load into a single
privacy-enhanced YouTube player only after clicking Play; changing the selection
stops the previous video. YouTube links remain available if playback or
JavaScript is unavailable. The gallery does not advance automatically.

Preview over HTTP (for example, `python3 -m http.server 8000`) rather than opening
the HTML file directly: YouTube requires an HTTP referrer for embedded playback.
