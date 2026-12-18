(function () {
    const currentScript = document.currentScript;
    const quizMode = currentScript.dataset.quiz === 'true';
    const workshopNav = currentScript.dataset.workshopNavigation ? JSON.parse(currentScript.dataset.workshopNavigation) : null;
    const quizPage = /\/quiz\.html$/.test(location.pathname);

    if (!window.__buildCourseNavbarHtml) {
        const request = new XMLHttpRequest();
        request.open("GET", "../../shared/course-navbar.js", false);
        request.send(null);
        if (request.status >= 200 && request.status < 300) {
            window.eval(request.responseText);
        } else {
            throw new Error(`Failed to load shared course navbar: ${request.status}`);
        }
    }

    // Compact link: icon + one character; full name stays as tooltip and for screen readers.
    const iconLabel = (iconClass, short, full) =>
        `<span title="${full}" class="inline-flex items-center gap-1"><i class="${iconClass}" aria-hidden="true"></i><span aria-hidden="true">${short}</span><span class="sr-only">${full}</span></span>`;

    const navHTML = window.__buildCourseNavbarHtml({
        activeWeeks: quizMode ? [] : [1, 2, 3, 5, 7, 9, 10, 11, 12, 15, 16],
        gradeLabel: quizMode ? (workshopNav?.gradeLabel || "考前練功坊｜六年級") : "六年級資訊課｜115-1",
        titleIconClass: "fa-solid fa-graduation-cap text-violet-700",
        titleClassName: "font-black text-slate-800 flex items-center text-lg tracking-wide whitespace-nowrap",
        navClassName: "bg-white/90 backdrop-blur-md sticky top-0 z-50 border-b border-violet-200 shadow-sm",
        containerClassName: "max-w-screen-2xl mx-auto px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3",
        linkClassName: "px-2 py-1.5 text-sm font-bold text-gray-600 hover:text-violet-700 hover:bg-violet-50 rounded-lg transition whitespace-nowrap",
        currentWeekClassName: "px-2 py-1.5 text-sm font-bold bg-violet-100 text-violet-800 rounded-lg shadow-sm whitespace-nowrap cursor-default",
        separatorClassName: "text-gray-300 mx-1",
        homeLabel: quizMode ? (quizPage ? '← 回上頁' : '單元選卷') : iconLabel('fa-solid fa-house', '首', '課程首頁'),
        homeHref: quizMode ? (workshopNav?.homeHref || 'quiz-library.html') : 'index.html',
        extraLinks: quizMode ? (workshopNav?.extraLinks || [
            { href: '/my-tree.html?course=grade6-115-1', label: '努力樹', iconClass: 'fa-solid fa-tree' },
            { href: 'index.html', label: '課程首頁' }
        ]) : [
            { href: 'quiz-library.html', label: iconLabel('fa-solid fa-dumbbell', '練功', '考前練功坊') },
            { href: 'boss-garden.html', label: iconLabel('fa-solid fa-crown', '魔', '魔王花園') },
            { href: 'typing-foundation.html', label: iconLabel('fa-solid fa-keyboard', '英', '英打基礎') },
            { href: 'zhuyin-foundation.html', label: iconLabel('fa-solid fa-keyboard', '中', '中打基礎') },
            { href: 'homework.html', label: iconLabel('fa-solid fa-file-arrow-up', '交', '交作業') },
            { href: '/my-tree.html?course=grade6-115-1', label: iconLabel('fa-solid fa-seedling', '樹', '努力樹') }
        ],
        showAuthBarOnWeekPages: true,
        showAuthBarOnHomePages: currentScript.dataset.homework === "true",
        authBarHtml: `
                    <span class="text-gray-300 mx-1 hidden md:inline">|</span>
                    <div id="nav-auth-bar" class="flex flex-nowrap items-center gap-2 lg:ml-2 shrink-0">
                        <div id="auth-status" class="max-w-[140px] md:max-w-[150px] px-3 py-1.5 rounded-full bg-violet-50 text-slate-700 text-sm font-bold border border-violet-100 truncate" title="登入狀態">未登入</div>
                        <a id="admin-btn" href="/admin-progress.html" class="hidden px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 font-black transition whitespace-nowrap" title="教師後台" aria-label="教師後台">
                            <i class="fa-solid fa-user-shield md:mr-1"></i><span class="hidden md:inline">後台</span>
                        </a>
                        <button id="login-btn" class="w-10 h-10 rounded-full border-2 border-violet-300 text-violet-700 hover:bg-violet-50 font-black transition flex items-center justify-center shrink-0" title="Google 登入" aria-label="Google 登入">
                            <i class="fa-brands fa-google text-lg"></i>
                        </button>
                        <button id="reset-progress-btn" class="hidden w-10 h-10 rounded-full bg-amber-500 text-white hover:bg-amber-400 font-black transition flex items-center justify-center shrink-0" title="重新闖關" aria-label="重新闖關">
                            <i class="fa-solid fa-rotate-left text-lg"></i>
                        </button>
                        <button id="logout-btn" class="hidden w-10 h-10 rounded-full bg-slate-700 text-white hover:bg-slate-600 font-black transition flex items-center justify-center shrink-0" title="登出" aria-label="登出">
                            <i class="fa-solid fa-right-from-bracket text-lg"></i>
                        </button>
                    </div>
        `
    });

    currentScript.insertAdjacentHTML("beforebegin", navHTML);
    currentScript.remove();

    // Show roster class/seat/name instead of the email once signed in.
    import('../../shared/grade6-nav-identity.js?v=20261107-roster-nav').then(({ initGrade6NavIdentity }) => initGrade6NavIdentity({ expanded: quizMode, provided: quizMode }))
        .catch(error => console.warn('grade6 navbar identity unavailable', error));
})();
