
(() => {
  // Prevent duplicate profile on the same page
  if (document.getElementById("tripmeta-developer-profile")) {
    return;
  }

  const style = document.createElement("style");

  style.textContent = `
    #tripmeta-developer-profile {
      position: fixed;
      left: 20px;
      bottom: 20px;
      z-index: 99999;

      display: flex;
      align-items: center;
      gap: 12px;

      padding: 10px 16px 10px 10px;
      background: rgba(15, 23, 42, 0.92);
      color: #f8fafc;

      border: 1px solid rgba(6, 182, 212, 0.45);
      border-radius: 18px;

      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.25);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);

      font-family: Inter, Arial, sans-serif;
      transition: transform 0.25s ease;
      box-sizing: border-box;
    }

    #tripmeta-developer-profile:hover {
      transform: translateY(-4px);
    }

    #tripmeta-developer-profile .developer-avatar {
      position: relative;
      width: 48px;
      height: 48px;
      flex-shrink: 0;
    }

    #tripmeta-developer-profile .developer-avatar img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
      object-position: center 25%;
      border: 2px solid #06b6d4;
      border-radius: 50%;
      box-sizing: border-box;
    }

    #tripmeta-developer-profile .developer-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    #tripmeta-developer-profile .developer-label {
      color: #94a3b8;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 1.5px;
    }

    #tripmeta-developer-profile .developer-name {
      color: #ffffff;
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
    }

    #tripmeta-developer-profile .developer-role {
      color: #67e8f9;
      font-size: 10px;
      white-space: nowrap;
    }

    #tripmeta-developer-profile .developer-icon {
      color: #22d3ee;
      font-size: 19px;
      margin-left: 4px;
    }

    @media (max-width: 600px) {
      #tripmeta-developer-profile {
        left: 10px;
        bottom: 10px;
        gap: 9px;
        padding: 8px 12px 8px 8px;
      }

      #tripmeta-developer-profile .developer-avatar {
        width: 40px;
        height: 40px;
      }

      #tripmeta-developer-profile .developer-name {
        font-size: 12px;
      }

      #tripmeta-developer-profile .developer-role {
        font-size: 9px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      #tripmeta-developer-profile,
      #tripmeta-developer-profile:hover {
        transition: none;
        transform: none;
      }
    }
  `;

  document.head.appendChild(style);

  const profile = document.createElement("div");
  profile.id = "tripmeta-developer-profile";

  profile.innerHTML = `
    <div class="developer-avatar">
      <img
        src="./assets/developer.jpg"
        alt="Pratyush Kumar - Developer"
      >
    </div>

    <div class="developer-info">
      <span class="developer-label">BUILT BY</span>
      <strong class="developer-name">Pratyush Kumar</strong>
      <span class="developer-role">
        &lt;/&gt; Developer · TripMeta AI
      </span>
    </div>

    <span class="developer-icon" aria-hidden="true">
      &lt;/&gt;
    </span>
  `;

  document.body.appendChild(profile);
})();
