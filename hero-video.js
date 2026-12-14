(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches) {
    return;
  }

  const root = document.documentElement;
  let player;
  let fallback = false;
  let paused = false;
  let revealed = false;
  let revealTimeout;
  root.classList.add("hero-loading");

  const loadingTimeout = window.setTimeout(() => {
    console.warn(
      "Hero background video did not start within 8 seconds; using the static photo."
    );
    showPoster();
  }, 8000);

  function revealHomepage() {
    revealed = true;
    root.classList.remove(
      "hero-loading",
      "hero-loading-started",
      "hero-loading-complete"
    );
  }

  function finishLoading(animate = false) {
    window.clearTimeout(loadingTimeout);
    if (revealed) {
      return;
    }
    if (animate) {
      if (!revealTimeout) {
        root.classList.add("hero-loading-complete");
        revealTimeout = window.setTimeout(revealHomepage, 750);
      }
      return;
    }
    window.clearTimeout(revealTimeout);
    revealHomepage();
  }

  function showPoster() {
    fallback = true;
    if (player && typeof player.destroy === "function") {
      player.destroy();
      player = undefined;
    }
    document.querySelector(".video-hero")?.classList.remove("video-playing");
    const toggle = document.querySelector(".hero-video-toggle");
    if (toggle) {
      toggle.hidden = true;
    }
    finishLoading();
  }

  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) {
      showPoster();
    }
  });

  document.addEventListener("DOMContentLoaded", initialize);

  function initialize() {
    const hero = document.querySelector(".video-hero");
    const video = document.querySelector("#hero-video-player");
    const toggle = document.querySelector(".hero-video-toggle");

    if (!hero || !video || !toggle || fallback) {
      finishLoading();
      return;
    }

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (!revealed) {
          root.classList.add("hero-loading-started");
        }
      });
    });

    window.onYouTubeIframeAPIReady = () => {
      if (fallback) {
        return;
      }
      player = new YT.Player(video, {
        host: "https://www.youtube-nocookie.com",
        videoId: "XGjr_OFNZZU",
        playerVars: {
          autoplay: 1,
          mute: 1,
          loop: 1,
          playlist: "XGjr_OFNZZU",
          controls: 0,
          disablekb: 1,
          playsinline: 1,
          origin: window.location.origin,
          rel: 0,
        },
        events: {
          onReady: () => {
            if (fallback) {
              return;
            }
            const iframe = player.getIframe();
            iframe.tabIndex = -1;
            iframe.title = "Cold in Berlin background video";
            if (reducedMotion.matches) {
              showPoster();
              return;
            }
            player.mute();
            player.playVideo();
          },
          onStateChange: (event) => {
            if (fallback) {
              return;
            }
            if (event.data === YT.PlayerState.PLAYING) {
              if (reducedMotion.matches) {
                showPoster();
                return;
              }
              hero.classList.add("video-playing");
              toggle.hidden = false;
              paused = false;
              toggle.textContent = "Pause background video";
              finishLoading(true);
            }
          },
          onAutoplayBlocked: () => {
            console.warn("Hero background autoplay was blocked; using the static photo.");
            showPoster();
          },
          onError: (event) => {
            console.error("Hero background video failed to play:", event.data);
            showPoster();
          },
        },
      });
    };

    toggle.addEventListener("click", () => {
      if (paused) {
        player.playVideo();
      } else {
        player.pauseVideo();
        paused = true;
        toggle.textContent = "Play background video";
      }
    });

    const api = document.createElement("script");
    api.src = "https://www.youtube.com/iframe_api";
    api.addEventListener("error", () => {
      console.error("Could not load the YouTube API for the hero background.");
      showPoster();
    });
    document.head.append(api);
  }
})();
