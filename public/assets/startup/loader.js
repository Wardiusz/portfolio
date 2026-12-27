(() => {
        const loader = document.getElementById('page-loader');
        const root = document.getElementById('root');
        if (loader.dataset.page === 'blog' && document.documentElement.hasAttribute('data-blog-direct-post')) {
          // A direct article link should render as soon as React is ready.
          loader.remove();
          root.removeAttribute('inert');
          return;
        }
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        root.setAttribute('aria-busy', 'true');
        const visibleAt = performance.now();
        let ready = false;
        const watchdog = setTimeout(() => {
          if (ready) return;
          loader.classList.add('has-error');
          const label = document.getElementById('loader-label');
          const tulip = loader.dataset.page === 'tulip';
          const polish = document.documentElement.lang === 'pl';
          label.textContent = tulip ? (polish ? 'TULIP ładuje się dłużej niż zwykle.' : 'TULIP is taking longer than expected.') : loader.dataset.page === 'blog' ? 'Blog is taking longer than expected.' : 'Portfolio is taking longer than expected.';
          if (tulip) document.getElementById('loader-retry').textContent = polish ? 'Odśwież stronę' : 'Reload page';
          label.hidden = false;
          document.getElementById('loader-retry').hidden = false;
        }, 12000);
        function finish() {
          loader.remove();
          root.removeAttribute('inert');
          root.removeAttribute('aria-busy');
          document.documentElement.classList.add('startup-complete');
        }
        function reveal() {
          if (reduce || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
          const canvas = document.getElementById('pixel-reveal');
          const ctx = canvas.getContext('2d');
          if (!ctx) { finish(); return; }
          // Each canvas pixel is a small screen tile. Shuffle all tiles once,
          // then erase them in random order across the entire viewport.
          const tileSize = 7;
          const duration = 950;
          const cols = canvas.width = Math.max(1, Math.ceil(loader.clientWidth / tileSize));
          const rows = canvas.height = Math.max(1, Math.ceil(loader.clientHeight / tileSize));
          const tiles = Array.from({ length: cols * rows }, (_, i) => i);
          for (let i = tiles.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
          }
          ctx.fillStyle = getComputedStyle(loader).backgroundColor;
          ctx.fillRect(0, 0, cols, rows);
          canvas.hidden = false;
          loader.classList.add('is-revealing');
          const start = performance.now();
          let erased = 0;
          function frame(now) {
            const progress = Math.max(0, Math.min(1, (now - start) / duration));
            if (progress === 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
            const target = Math.floor(tiles.length * progress);
            while (erased < target) {
              const tile = tiles[erased++];
              ctx.clearRect(tile % cols, Math.floor(tile / cols), 1, 1);
            }
            requestAnimationFrame(frame);
          }
          requestAnimationFrame(frame);
        }
        window.addEventListener('portfolio:ready', () => {
          ready = true;
          clearTimeout(watchdog);
          const minimum = reduce ? 0 : 2000;
          const remaining = Math.max(0, minimum - (performance.now() - visibleAt));
          setTimeout(reveal, remaining);
        }, { once: true });
      })();
