(function () {
  const data = window.IDIOM_DATA || [];
  let currentIndex = 0;
  let showPinyin = true;
  let isSlow = false;
  let quizState = {}; // { "idiomId-qIdx": selectedOptionIndex }

  const pillStrip = document.getElementById("pillStrip");
  const mainContent = document.getElementById("mainContent");
  const pinyinToggle = document.getElementById("pinyinToggle");
  const projectorToggle = document.getElementById("projectorToggle");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const navProgress = document.getElementById("navProgress");
  const audio = document.getElementById("storyAudio");

  // Modal elements
  const drawBtn = document.getElementById("drawBtn");
  const drawModal = document.getElementById("drawModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const drawTag = document.getElementById("drawTag");
  const drawMain = document.getElementById("drawMain");
  const drawAnswer = document.getElementById("drawAnswer");
  const revealDrawBtn = document.getElementById("revealDrawBtn");
  const nextDrawBtn = document.getElementById("nextDrawBtn");

  // Build random challenge deck (situation guess + discussion prompts)
  const drawDeck = [
    {
      tag: "情境猜成語",
      prompt: "室友已經把報告寫得很清楚了，但為了湊字數又加了三頁沒關係的內容，結果扣分了。這叫什麼？",
      answer: "畫蛇添足（huà shé tiān zú）— 多做了沒用、反而壞事的事。"
    },
    {
      tag: "情境猜成語",
      prompt: "小華每天睡到中午十二點，卻笑室友早上十點起床太晚。這叫什麼？",
      answer: "五十步笑百步（wǔshí bù xiào bǎi bù）— 自己也有同樣問題，卻笑別人。"
    },
    {
      tag: "情境猜成語",
      prompt: "剛開始學中文就想一天背 200 個生詞、直接讀古文，結果三天後就放棄了。這比較像哪個成語？",
      answer: "揠苗助長（yà miáo zhù zhǎng）— 急著求成，違反順序反而弄壞事情。"
    },
    {
      tag: "情境猜成語",
      prompt: "朋友說好晚上七點要請大家吃飯，結果六點半又改說不去了，還常常這樣改變主意。",
      answer: "朝三暮四（zhāo sān mù sì）— 常常改變心意，沒有定性。"
    },
    {
      tag: "情境猜成語",
      prompt: "手機 App 介面已經全部改版了，他還是照著三年前截圖的舊按鈕位置一直點，結果一直找不到功能。",
      answer: "刻舟求劍（kè zhōu qiú jiàn）— 情況變了，做法卻不懂變通。"
    },
    {
      tag: "情境猜成語",
      prompt: "過年分糖果時，弟弟自己先拿最小顆的，把大顆的留給哥哥姐姐。",
      answer: "孔融讓梨（Kǒngróng ràng lí）— 懂得謙讓、敬重長輩或他人。"
    },
    {
      tag: "情境猜成語",
      prompt: "爸爸隨口答應小孩考完試就帶他去吃大餐，雖然後來工作很忙，還是說話算話帶他去了。",
      answer: "殺彘教子（shā zhì jiào zǐ）— 答應別人的事就一定要做到，言而有信。"
    }
  ];

  // Add discussion questions to deck too
  data.forEach((item) => {
    item.discussion.forEach((q) => {
      drawDeck.push({
        tag: `兩人聊一聊｜${item.title}`,
        prompt: q,
        answer: `參考句型：${item.talkTip}`
      });
    });
  });

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  function renderPills() {
    pillStrip.innerHTML = data
      .map(
        (item, idx) => `
      <button
        type="button"
        class="idiom-pill ${idx === currentIndex ? "active" : ""}"
        data-idx="${idx}"
      >
        <span class="pill-num">${item.num}</span>
        <span>${item.title}</span>
      </button>
    `
      )
      .join("");

    pillStrip.querySelectorAll(".idiom-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectIdiom(Number(btn.dataset.idx));
      });
    });

    const activePill = pillStrip.querySelector(".idiom-pill.active");
    if (activePill) {
      activePill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }

  function selectIdiom(idx) {
    if (idx < 0 || idx >= data.length) return;
    currentIndex = idx;
    audio.pause();
    audio.currentTime = 0;
    renderPills();
    renderMain();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderMain() {
    const item = data[currentIndex];
    audio.src = item.audio;
    audio.playbackRate = isSlow ? 0.85 : 1.0;

    mainContent.innerHTML = `
      <div class="col-primary">
      <section class="hero-card" style="--theme: ${item.themeColor}">
        <div class="hero-accent-bar"></div>
        <div class="hero-meta">
          <span class="cat-badge">${item.category}｜第 ${item.num} 篇</span>
          <span class="hero-emoji">${item.emoji}</span>
        </div>
        <h2 class="idiom-title">${item.title}</h2>
        <div class="idiom-pinyin">${item.pinyin}</div>
        <div class="meaning-box">
          <strong>核心寓意：</strong>${item.meaning}
        </div>
        <div class="audio-player">
          <div class="audio-controls">
            <button id="playBtn" class="play-btn" type="button" aria-label="播放故事語音">▶</button>
            <div class="audio-info">
              <div class="audio-label">
                <span>故事自然語音朗讀</span>
                <span id="audioTime" class="audio-time">0:00 / 0:00</span>
              </div>
              <input id="progressRange" class="progress-range" type="range" min="0" max="100" value="0" />
            </div>
            <button id="speedBtn" class="speed-btn ${isSlow ? "slow" : ""}" type="button">
              ${isSlow ? "0.85x" : "1.0x"}
            </button>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3 class="section-title">📖 成語故事</h3>
          <span class="section-badge">可切換上方拼音</span>
        </div>
        <div class="story-body">
          ${item.story.map((p) => `<p>${p}</p>`).join("")}
        </div>
        ${
          item.youtube
            ? `<a class="yt-link-btn" href="${item.youtube.url}" target="_blank" rel="noopener noreferrer">
                <span class="yt-icon">▶</span>
                <span class="yt-text">
                  <strong>看 YouTube 成語動畫</strong>
                  <small>${item.youtube.title}（${item.youtube.duration}）</small>
                </span>
                <span class="yt-arrow">↗</span>
              </a>`
            : ""
        }
      </section>
      </div>

      <div class="col-secondary">
      <section class="card">
        <div class="section-header">
          <h3 class="section-title">📝 故事詞彙</h3>
          <span class="section-badge">${item.vocab.length} 個重點詞</span>
        </div>
        <div class="vocab-list">
          ${item.vocab
            .map(
              (v) => `
            <div class="vocab-item">
              <div class="vocab-head">
                <span class="vocab-word">${v.word}</span>
                <span class="vocab-py">${v.pinyin}</span>
              </div>
              <div class="vocab-desc">${v.desc}</div>
            </div>
          `
            )
            .join("")}
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3 class="section-title">✅ 理解小測驗</h3>
          <span class="section-badge">點選選項看解析</span>
        </div>
        <div>
          ${item.quiz
            .map((qz, qIdx) => {
              const key = `${item.id}-${qIdx}`;
              const chosen = quizState[key];
              const isAnswered = chosen !== undefined;
              const isCorrect = chosen === qz.answer;
              return `
              <div class="quiz-block">
                <p class="quiz-q">${qIdx + 1}. ${qz.q}</p>
                <div class="quiz-options">
                  ${qz.options
                    .map((opt, oIdx) => {
                      let cls = "quiz-opt";
                      if (isAnswered) {
                        if (oIdx === qz.answer) cls += " correct";
                        else if (oIdx === chosen) cls += " wrong";
                      }
                      const letter = ["A", "B", "C", "D"][oIdx] || "";
                      return `<button type="button" class="${cls}" data-q="${qIdx}" data-o="${oIdx}">${letter}. ${opt}</button>`;
                    })
                    .join("")}
                </div>
                <div class="quiz-feedback ${isAnswered ? "show " + (isCorrect ? "ok" : "no") : ""}">
                  ${isAnswered ? (isCorrect ? "✔ 答對了！" : "✘ 再想一下喔！") + " " + qz.explain : ""}
                </div>
              </div>
            `;
            })
            .join("")}
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3 class="section-title">🇹🇼 臺灣人現在怎麼用？</h3>
          <span class="section-badge">日常口語例句</span>
        </div>
        <div>
          ${item.modernUse
            .map(
              (u) => `
            <div class="use-item">
              <div class="use-scene">${u.scene}</div>
              <div class="use-text">${u.text}</div>
            </div>
          `
            )
            .join("")}
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3 class="section-title">💬 兩人聊一聊</h3>
          <span class="section-badge">課堂口語討論</span>
        </div>
        <div class="discuss-list">
          ${item.discussion
            .map(
              (dq, dIdx) => `
            <div class="discuss-q">
              <span class="discuss-num">Q${dIdx + 1}</span>${dq}
            </div>
          `
            )
            .join("")}
        </div>
        <div class="talk-tip">${item.talkTip}</div>
      </section>
      </div>
    `;

    bindAudioControls();
    bindQuizControls(item.id);
    updateBottomNav();
  }

  function bindAudioControls() {
    const playBtn = document.getElementById("playBtn");
    const progressRange = document.getElementById("progressRange");
    const audioTime = document.getElementById("audioTime");
    const speedBtn = document.getElementById("speedBtn");

    playBtn.addEventListener("click", () => {
      if (audio.paused) {
        audio.play().catch(() => {});
      } else {
        audio.pause();
      }
    });

    speedBtn.addEventListener("click", () => {
      isSlow = !isSlow;
      audio.playbackRate = isSlow ? 0.85 : 1.0;
      speedBtn.textContent = isSlow ? "0.85x" : "1.0x";
      speedBtn.classList.toggle("slow", isSlow);
    });

    progressRange.addEventListener("input", () => {
      if (isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (Number(progressRange.value) / 100) * audio.duration;
      }
    });

    audio.onplay = () => {
      playBtn.textContent = "❚❚";
    };
    audio.onpause = () => {
      playBtn.textContent = "▶";
    };
    audio.onended = () => {
      playBtn.textContent = "▶";
    };
    audio.onloadedmetadata = () => {
      audioTime.textContent = `0:00 / ${formatTime(audio.duration)}`;
    };
    audio.ontimeupdate = () => {
      const dur = audio.duration || 0;
      const cur = audio.currentTime || 0;
      progressRange.value = dur > 0 ? Math.round((cur / dur) * 100) : 0;
      audioTime.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
    };
  }

  function bindQuizControls(idiomId) {
    mainContent.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qIdx = Number(btn.dataset.q);
        const oIdx = Number(btn.dataset.o);
        quizState[`${idiomId}-${qIdx}`] = oIdx;
        renderMainWithoutAudioReset(qIdx);
      });
    });
  }

  function renderMainWithoutAudioReset(focusQIdx) {
    // Update only the quiz section so audio keeps playing smoothly
    const item = data[currentIndex];
    const blocks = mainContent.querySelectorAll(".quiz-block");
    const qz = item.quiz[focusQIdx];
    const block = blocks[focusQIdx];
    if (!block || !qz) return;

    const chosen = quizState[`${item.id}-${focusQIdx}`];
    const isCorrect = chosen === qz.answer;

    block.querySelectorAll(".quiz-opt").forEach((optBtn, oIdx) => {
      optBtn.classList.remove("correct", "wrong");
      if (oIdx === qz.answer) optBtn.classList.add("correct");
      else if (oIdx === chosen) optBtn.classList.add("wrong");
    });

    const fb = block.querySelector(".quiz-feedback");
    fb.className = `quiz-feedback show ${isCorrect ? "ok" : "no"}`;
    fb.textContent = `${isCorrect ? "✔ 答對了！" : "✘ 再想一下喔！"} ${qz.explain}`;
  }

  function updateBottomNav() {
    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex === data.length - 1;
    navProgress.textContent = `${currentIndex + 1} / ${data.length}`;
  }

  pinyinToggle.addEventListener("click", () => {
    showPinyin = !showPinyin;
    document.body.classList.toggle("hide-pinyin", !showPinyin);
    pinyinToggle.classList.toggle("active", showPinyin);
    pinyinToggle.setAttribute("aria-pressed", String(showPinyin));
    pinyinToggle.textContent = showPinyin ? "拼音：開" : "拼音：關";
  });

  if (projectorToggle) {
    projectorToggle.addEventListener("click", () => {
      const isProj = document.body.classList.toggle("projector-mode");
      projectorToggle.classList.toggle("active", isProj);
      projectorToggle.setAttribute("aria-pressed", String(isProj));
      projectorToggle.textContent = isProj ? "📽 投影：大字" : "📽 投影放大";
    });
  }

  prevBtn.addEventListener("click", () => selectIdiom(currentIndex - 1));
  nextBtn.addEventListener("click", () => selectIdiom(currentIndex + 1));

  // Random draw modal
  function pickRandomCard() {
    const card = drawDeck[Math.floor(Math.random() * drawDeck.length)];
    drawTag.textContent = card.tag;
    drawMain.textContent = card.prompt;
    drawAnswer.textContent = card.answer;
    drawAnswer.classList.remove("show");
  }

  drawBtn.addEventListener("click", () => {
    pickRandomCard();
    drawModal.classList.add("open");
  });

  closeModalBtn.addEventListener("click", () => {
    drawModal.classList.remove("open");
  });

  drawModal.addEventListener("click", (e) => {
    if (e.target === drawModal) drawModal.classList.remove("open");
  });

  revealDrawBtn.addEventListener("click", () => {
    drawAnswer.classList.add("show");
  });

  nextDrawBtn.addEventListener("click", pickRandomCard);

  // Initial render
  renderPills();
  renderMain();
})();
