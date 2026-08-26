// Main Application Controller for Krishi WorkConnect

const App = {
  currentUser: null,
  activeWorkerTab: 'available', // 'available' | 'upcoming' | 'history'
  selectedVillage: 'all',
  searchQuery: '',
  jobs: [],
  farmerJobs: [],
  workerApps: [],
  workerHistory: null,

  async init() {
    // Check existing auth token
    const token = API.getToken();
    if (token) {
      try {
        const meRes = await API.auth.me();
        this.currentUser = meRes.user;
      } catch (e) {
        console.warn('Session expired or invalid token');
        API.setToken(null);
        this.currentUser = null;
      }
    }

    // Default to Worker Lakshmi for demo if not logged in
    if (!this.currentUser) {
      try {
        const demoRes = await API.auth.demoLogin('worker_lakshmi');
        this.currentUser = demoRes.user;
      } catch (e) {
        console.warn('Could not auto-login demo worker:', e);
      }
    }

    this.bindEvents();
    this.updateAuthNav();
    await this.renderCurrentView();
    window.I18n.updatePageLanguage();
  },

  bindEvents() {
    // Demo Account Switcher clicks
    document.querySelectorAll('.demo-chip[data-demo]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const demoKey = e.currentTarget.getAttribute('data-demo');
        await this.handleDemoSwitch(demoKey);
      });
    });

    // Language change listener to re-render dynamic content
    window.addEventListener('languageChanged', () => {
      this.updateAuthNav();
      this.renderCurrentView();
    });

    // Close modals on Escape key
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeModals();
      }
    });
  },

  async handleDemoSwitch(demoKey) {
    try {
      this.showToast('Switching demo account...', 'info');
      const res = await API.auth.demoLogin(demoKey);
      this.currentUser = res.user;
      this.activeWorkerTab = 'available';

      // Update active state on chips
      document.querySelectorAll('.demo-chip[data-demo]').forEach((chip) => {
        chip.classList.toggle('active', chip.getAttribute('data-demo') === demoKey);
      });

      this.updateAuthNav();
      await this.renderCurrentView();
      this.showToast(`Logged in as ${this.currentUser.name} (${this.currentUser.role})`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  async handleResetDemo() {
    if (!confirm('Reset all jobs, applications, attendance, and payments to default initial state?')) return;
    try {
      await API.request('/auth/reset-demo', { method: 'POST' });
      this.showToast('Demo data reset to default successfully!', 'success');
      await this.renderCurrentView();
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  updateAuthNav() {
    const container = document.getElementById('auth-controls');
    if (!container) return;

    if (this.currentUser) {
      const isFarmer = this.currentUser.role === 'FARMER';
      container.innerHTML = `
        <div class="user-badge" aria-label="Logged in user profile">
          <span style="font-size: 1.1rem;" aria-hidden="true">${isFarmer ? '👨‍🌾' : '👩‍🌾'}</span>
          <strong>${this.escapeHtml(this.currentUser.name)}</strong>
          <span class="role-pill ${isFarmer ? 'role-farmer' : 'role-worker'}">
            ${isFarmer ? window.I18n.t('farmerRole') : window.I18n.t('workerRole')}
          </span>
          <span style="color: var(--primary-100); font-size: 0.8rem;">📍 ${this.escapeHtml(this.currentUser.village)}</span>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" onclick="window.API.auth.logout()" aria-label="Logout">
          <span data-i18n="logout">${window.I18n.t('logout')}</span>
        </button>
      `;
    } else {
      container.innerHTML = `
        <button type="button" class="btn btn-secondary btn-sm" onclick="window.App.openAuthModal('login')" aria-label="Login or Register">
          <span data-i18n="login">${window.I18n.t('login')}</span>
        </button>
      `;
    }
  },

  async renderCurrentView() {
    const container = document.getElementById('view-container');
    if (!container) return;

    if (!this.currentUser || this.currentUser.role === 'WORKER') {
      await this.renderWorkerView(container);
    } else if (this.currentUser.role === 'FARMER') {
      await this.renderFarmerView(container);
    }
  },

  // ==========================================
  // WORKER VIEW & CONTROLLERS
  // ==========================================
  async renderWorkerView(container) {
    container.innerHTML = `
      <!-- Worker Navigation Tabs -->
      <nav class="tab-bar" role="tablist" aria-label="Worker views">
        <button type="button" class="tab-btn ${this.activeWorkerTab === 'available' ? 'active' : ''}" 
          role="tab" aria-selected="${this.activeWorkerTab === 'available'}" onclick="window.App.setWorkerTab('available')">
          <span data-i18n="tabAvailableJobs">${window.I18n.t('tabAvailableJobs')}</span>
        </button>
        <button type="button" class="tab-btn ${this.activeWorkerTab === 'upcoming' ? 'active' : ''}" 
          role="tab" aria-selected="${this.activeWorkerTab === 'upcoming'}" onclick="window.App.setWorkerTab('upcoming')">
          <span data-i18n="tabMyWork">${window.I18n.t('tabMyWork')}</span>
        </button>
        <button type="button" class="tab-btn ${this.activeWorkerTab === 'history' ? 'active' : ''}" 
          role="tab" aria-selected="${this.activeWorkerTab === 'history'}" onclick="window.App.setWorkerTab('history')">
          <span data-i18n="tabHistory">${window.I18n.t('tabHistory')}</span>
        </button>
      </nav>

      <div id="worker-tab-content">
        <p style="text-align: center; padding: 20px;">Loading...</p>
      </div>
    `;

    if (this.activeWorkerTab === 'available') {
      await this.loadAvailableJobs();
    } else if (this.activeWorkerTab === 'upcoming') {
      await this.loadWorkerUpcoming();
    } else if (this.activeWorkerTab === 'history') {
      await this.loadWorkerHistory();
    }
  },

  async setWorkerTab(tab) {
    this.activeWorkerTab = tab;
    await this.renderCurrentView();
  },

  async loadAvailableJobs() {
    const tabContent = document.getElementById('worker-tab-content');
    if (!tabContent) return;

    try {
      const params = {};
      if (this.selectedVillage && this.selectedVillage !== 'all') {
        params.village = this.selectedVillage;
      }
      if (this.searchQuery) {
        params.search = this.searchQuery;
      }

      const res = await API.jobs.list(params);
      this.jobs = res.jobs || [];

      // Also get worker applications to show applied/confirmed status
      const appMap = new Map();
      if (this.currentUser && this.currentUser.role === 'WORKER') {
        try {
          const appRes = await API.worker.getApplications();
          (appRes.applications || []).forEach((a) => {
            appMap.set(a.jobId, a.status);
          });
        } catch (e) {}
      }

      tabContent.innerHTML = `
        <!-- Filter and Search Bar -->
        <div class="filter-card">
          <div class="search-input-wrapper">
            <span class="search-icon" aria-hidden="true">🔍</span>
            <input type="text" class="search-input" id="job-search-input" 
              placeholder="${window.I18n.t('searchPlaceholder')}" 
              value="${this.escapeHtml(this.searchQuery)}"
              oninput="window.App.handleSearch(this.value)"
              aria-label="Search available farm jobs">
          </div>

          <label for="village-filter" style="display:none;">${window.I18n.t('filterByVillage')}</label>
          <select id="village-filter" class="village-filter-select" onchange="window.App.handleVillageFilter(this.value)" aria-label="Filter by Village">
            <option value="all" ${this.selectedVillage === 'all' ? 'selected' : ''}>🌐 ${window.I18n.t('allVillages')}</option>
            <option value="Kankipadu" ${this.selectedVillage === 'Kankipadu' ? 'selected' : ''}>📍 Kankipadu (కంకిపాడు)</option>
            <option value="Gollapudi" ${this.selectedVillage === 'Gollapudi' ? 'selected' : ''}>📍 Gollapudi (గొల్లపూడి)</option>
            <option value="Gudivada" ${this.selectedVillage === 'Gudivada' ? 'selected' : ''}>📍 Gudivada (గుడివాడ)</option>
            <option value="Nuzvid" ${this.selectedVillage === 'Nuzvid' ? 'selected' : ''}>📍 Nuzvid (నూజివీడు)</option>
            <option value="Tadepalli" ${this.selectedVillage === 'Tadepalli' ? 'selected' : ''}>📍 Tadepalli (తాడేపల్లి)</option>
          </select>
        </div>

        <div style="margin-bottom: 14px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
          <h2 style="font-size: 1.25rem;" data-i18n="availableJobsTitle">${window.I18n.t('availableJobsTitle')} (${this.jobs.length})</h2>
          <span style="font-size: 0.85rem; color: var(--text-light);">${window.I18n.t('availableJobsSubtitle')}</span>
        </div>

        ${
          this.jobs.length === 0
            ? `
          <div class="empty-state">
            <div class="empty-icon" aria-hidden="true">🌾</div>
            <h3>${window.I18n.t('noJobsFound')}</h3>
            <p>Try switching villages or clearing your search keywords.</p>
          </div>
        `
            : `
          <div class="jobs-grid">
            ${this.jobs
              .map((job) => {
                const userAppStatus = appMap.get(job.id);
                const isConfirmed = userAppStatus === 'CONFIRMED';
                const isApplied = userAppStatus === 'APPLIED';
                const isFull = job.status === 'FULL';
                const whatsappMsg = encodeURIComponent(
                  `Namaste ${job.farmerName} garu, I saw your Krishi WorkConnect job for ${job.crop} (${job.workType}) in ${job.village} on ${job.date}. I am interested in working.`
                );

                return `
                <article class="job-card" aria-label="${this.escapeHtml(job.crop)} ${this.escapeHtml(job.workType)} job">
                  <div>
                    <div class="job-card-header">
                      <div>
                        <h3 class="job-crop">🌾 ${this.escapeHtml(job.crop)}</h3>
                        <span style="font-size: 0.95rem; font-weight: 600; color: var(--primary-700);">🔨 ${this.escapeHtml(job.workType)}</span>
                      </div>
                      <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px;">
                        <span class="job-status-pill status-${job.status}">${this.escapeHtml(job.status)}</span>
                        ${
                          isConfirmed
                            ? `<span class="attendance-badge" style="background: var(--status-open-bg); color: var(--status-open-text);">Confirmed ✓</span>`
                            : ''
                        }
                      </div>
                    </div>

                    <div class="job-details-list">
                      <div class="job-detail-item">
                        <span>📅</span>
                        <div><strong>${window.I18n.t('date')}:</strong> ${this.escapeHtml(job.date)}</div>
                      </div>
                      <div class="job-detail-item">
                        <span>⏰</span>
                        <div><strong>${window.I18n.t('time')}:</strong> ${this.escapeHtml(job.startTime || '07:00 AM')}</div>
                      </div>
                      <div class="job-detail-item">
                        <span>👥</span>
                        <div><strong>${window.I18n.t('workersNeeded')}:</strong> ${job.confirmedCount || 0} / ${job.workersRequired}</div>
                      </div>
                      <div class="job-detail-item">
                        <span>📍</span>
                        <div><strong>${window.I18n.t('village')}:</strong> ${this.escapeHtml(job.village)}</div>
                      </div>
                      <div class="job-wage-badge">
                        <span>💰 ${window.I18n.t('wage')}:</span>
                        <span>₹${job.wage} <small style="font-size: 0.75rem; font-weight: normal;">${window.I18n.t('wagePerDay')}</small></span>
                      </div>
                    </div>

                    ${
                      job.fieldLocation
                        ? `<p style="font-size: 0.85rem; color: var(--text-main); margin-bottom: 8px;"><strong>📍 ${window.I18n.t('location')}:</strong> ${this.escapeHtml(job.fieldLocation)}</p>`
                        : ''
                    }
                    
                    ${
                      job.description
                        ? `<div class="job-description">${this.escapeHtml(job.description)}</div>`
                        : ''
                    }

                    <div class="job-farmer-info">
                      <span>👨‍🌾 <strong>${this.escapeHtml(job.farmerName)}</strong></span>
                      <span style="font-family: monospace; color: var(--text-muted);">📞 ${this.escapeHtml(job.farmerPhone || '')}</span>
                    </div>
                  </div>

                  <div class="job-actions">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="window.App.openJobDetailsModal('${job.id}')">
                      👁️ ${window.I18n.t('viewDetails')}
                    </button>
                    <a href="tel:${this.escapeHtml(job.farmerPhone || '')}" class="btn btn-call btn-sm" aria-label="Call farmer ${this.escapeHtml(job.farmerName)}">
                      📞 ${window.I18n.t('callFarmer')}
                    </a>
                    <a href="https://wa.me/91${this.escapeHtml(job.farmerPhone || '')}?text=${whatsappMsg}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm" aria-label="WhatsApp farmer ${this.escapeHtml(job.farmerName)}">
                      💬 ${window.I18n.t('whatsApp')}
                    </a>
                    <button type="button" class="btn ${isApplied || isConfirmed ? 'btn-secondary' : 'btn-primary'} btn-sm btn-apply" 
                      ${isApplied || isConfirmed || isFull ? 'disabled' : ''} 
                      onclick="window.App.handleApplyJob('${job.id}')"
                      aria-label="Express interest in ${this.escapeHtml(job.crop)} job">
                      ${isConfirmed ? window.I18n.t('confirmed') : (isApplied ? window.I18n.t('applied') : (isFull ? window.I18n.t('statusFull') : '✋ ' + window.I18n.t('applyNow')))}
                    </button>
                  </div>
                </article>
              `;
              })
              .join('')}
          </div>
        `
        }
      `;
    } catch (err) {
      tabContent.innerHTML = `<div class="alert-toast alert-error" style="position: static; transform: none; opacity: 1;">${err.message}</div>`;
    }
  },

  handleVillageFilter(village) {
    this.selectedVillage = village;
    this.loadAvailableJobs();
  },

  handleSearch(val) {
    this.searchQuery = val;
    clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => {
      this.loadAvailableJobs();
    }, 250);
  },

  async openJobDetailsModal(jobId) {
    const modal = document.getElementById('job-details-modal');
    const body = document.getElementById('job-details-modal-body');
    if (!modal || !body) return;

    try {
      const res = await API.jobs.getById(jobId);
      const job = res.job;
      const whatsappMsg = encodeURIComponent(
        `Namaste ${job.farmerName} garu, I saw your Krishi WorkConnect job for ${job.crop} (${job.workType}) in ${job.village} on ${job.date}. I am interested in working.`
      );

      body.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
          <div>
            <h3 style="font-size: 1.3rem; color: var(--primary-900);">🌾 ${this.escapeHtml(job.crop)}</h3>
            <p style="font-weight: 600; color: var(--primary-700); font-size: 1.05rem;">🔨 ${this.escapeHtml(job.workType)}</p>
          </div>
          <span class="job-status-pill status-${job.status}">${job.status}</span>
        </div>

        <div class="job-wage-badge" style="margin: 12px 0;">
          <span>💰 Guaranteed Daily Wage:</span>
          <span>₹${job.wage} <small>${window.I18n.t('wagePerDay')}</small></span>
        </div>

        <div class="job-details-list">
          <div class="job-detail-item"><span>📅</span> <strong>${window.I18n.t('date')}:</strong> ${this.escapeHtml(job.date)}</div>
          <div class="job-detail-item"><span>⏰</span> <strong>${window.I18n.t('time')}:</strong> ${this.escapeHtml(job.startTime || '07:00 AM')}</div>
          <div class="job-detail-item"><span>👥</span> <strong>${window.I18n.t('workersNeeded')}:</strong> ${job.confirmedCount || 0}/${job.workersRequired}</div>
          <div class="job-detail-item"><span>📍</span> <strong>${window.I18n.t('village')}:</strong> ${this.escapeHtml(job.village)}</div>
        </div>

        ${
          job.fieldLocation
            ? `<div style="background: var(--bg-subtle); padding: 10px; border-radius: var(--radius-md); font-size: 0.9rem; margin-bottom: 8px;">
                <strong>📍 Field Landmark / Location:</strong><br>${this.escapeHtml(job.fieldLocation)}
              </div>`
            : ''
        }

        ${
          job.description
            ? `<div style="background: var(--bg-subtle); padding: 10px; border-radius: var(--radius-md); font-size: 0.9rem; margin-bottom: 12px;">
                <strong>📝 Work Description & Food:</strong><br>${this.escapeHtml(job.description)}
              </div>`
            : ''
        }

        <div style="background: var(--primary-50); border: 1px solid var(--primary-100); padding: 12px; border-radius: var(--radius-md); margin-bottom: 12px;">
          <h4 style="font-size: 0.95rem; margin-bottom: 4px;" data-i18n="contactFarmerDirectly">${window.I18n.t('contactFarmerDirectly')}</h4>
          <p style="font-size: 0.9rem;">👨‍🌾 <strong>${this.escapeHtml(job.farmerName)}</strong> • 📞 ${this.escapeHtml(job.farmerPhone)}</p>
          <div style="display: flex; gap: 8px; margin-top: 8px;">
            <a href="tel:${this.escapeHtml(job.farmerPhone)}" class="btn btn-call btn-sm" style="flex: 1;">
              📞 ${window.I18n.t('callFarmer')}
            </a>
            <a href="https://wa.me/91${this.escapeHtml(job.farmerPhone)}?text=${whatsappMsg}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm" style="flex: 1;">
              💬 ${window.I18n.t('whatsApp')}
            </a>
          </div>
        </div>

        <p style="font-size: 0.8rem; color: var(--text-light); text-align: center;" data-i18n="safetyNotice">
          ${window.I18n.t('safetyNotice')}
        </p>

        <div class="modal-footer" style="padding: 12px 0 0 0; margin-top: 14px;">
          <button type="button" class="btn btn-secondary" onclick="window.App.closeModals()" data-i18n="cancelBtn">Close</button>
          <button type="button" class="btn btn-primary" onclick="window.App.handleApplyJob('${job.id}'); window.App.closeModals();">
            ✋ ${window.I18n.t('applyNow')}
          </button>
        </div>
      `;

      modal.classList.add('active');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  async handleApplyJob(jobId) {
    if (!this.currentUser) {
      this.openAuthModal('login');
      return;
    }

    try {
      const res = await API.jobs.apply(jobId);
      this.showToast(res.message || 'Interest submitted successfully!', 'success');
      await this.loadAvailableJobs();
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  async loadWorkerUpcoming() {
    const tabContent = document.getElementById('worker-tab-content');
    if (!tabContent) return;

    try {
      const res = await API.worker.getApplications();
      const apps = res.applications || [];

      if (apps.length === 0) {
        tabContent.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">📋</div>
            <h3>No upcoming work</h3>
            <p>Go to "Available Jobs" to find and apply for farm jobs in your village.</p>
          </div>
        `;
        return;
      }

      tabContent.innerHTML = `
        <div class="jobs-grid">
          ${apps
            .map((item) => {
              const job = item.job || {};
              const att = item.attendance;
              const pay = item.payment;
              const isConfirmed = item.status === 'CONFIRMED';

              return `
              <div class="job-card" style="border-left: 5px solid ${isConfirmed ? 'var(--primary-600)' : 'var(--accent-gold)'};">
                <div>
                  <div class="job-card-header">
                    <div>
                      <h3 class="job-crop">🌾 ${this.escapeHtml(job.crop || 'Farm Job')}</h3>
                      <span style="font-weight: 600; color: var(--primary-700);">🔨 ${this.escapeHtml(job.workType || '')}</span>
                    </div>
                    <span class="job-status-pill status-${item.status}">${this.escapeHtml(item.status)}</span>
                  </div>

                  <div class="job-details-list">
                    <div class="job-detail-item"><span>📅</span> <strong>${this.escapeHtml(job.date || '')}</strong></div>
                    <div class="job-detail-item"><span>⏰</span> <strong>${this.escapeHtml(job.startTime || '07:00 AM')}</strong></div>
                    <div class="job-detail-item"><span>📍</span> ${this.escapeHtml(job.village || '')}</div>
                    <div class="job-detail-item"><span>💰</span> <strong>₹${job.wage || 0}</strong></div>
                  </div>

                  <div style="background: var(--bg-subtle); padding: 10px; border-radius: var(--radius-md); margin-bottom: 12px; font-size: 0.85rem;">
                    <div><strong>${window.I18n.t('attendance')}:</strong> 
                      ${att ? `<span class="attendance-badge att-${att.status.toLowerCase()}">${att.status}</span>` : '<span style="color: var(--text-light);">Not marked yet</span>'}
                    </div>
                    <div style="margin-top: 4px;"><strong>${window.I18n.t('payment')}:</strong> 
                      ${pay ? `<span class="payment-badge pay-${pay.status.toLowerCase()}">${pay.status} (₹${pay.amount || job.wage})</span>` : '<span style="color: var(--text-light);">Pending work completion</span>'}
                    </div>
                  </div>

                  <div class="job-farmer-info">
                    <span>👨‍🌾 <strong>${this.escapeHtml(job.farmerName || '')}</strong></span>
                    <span>📞 ${this.escapeHtml(job.farmerPhone || '')}</span>
                  </div>
                </div>

                <div class="job-actions">
                  <a href="tel:${this.escapeHtml(job.farmerPhone || '')}" class="btn btn-call btn-sm btn-full">
                    📞 ${window.I18n.t('callFarmer')}
                  </a>
                </div>
              </div>
            `;
            })
            .join('')}
        </div>
      `;
    } catch (err) {
      tabContent.innerHTML = `<div class="alert-toast alert-error" style="position: static; transform: none; opacity: 1;">${err.message}</div>`;
    }
  },

  async loadWorkerHistory() {
    const tabContent = document.getElementById('worker-tab-content');
    if (!tabContent) return;

    try {
      const res = await API.worker.getWorkHistory();
      const stats = res.stats || {};
      const history = res.history || [];

      tabContent.innerHTML = `
        <div class="stats-row">
          <div class="stat-card">
            <span class="stat-label" data-i18n="totalEarned">${window.I18n.t('totalEarned')}</span>
            <span class="stat-value">₹${stats.totalEarned || 0}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label" data-i18n="jobsCompleted">${window.I18n.t('jobsCompleted')}</span>
            <span class="stat-value">${stats.totalJobsCompleted || 0}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label" data-i18n="pendingWages">${window.I18n.t('pendingWages')}</span>
            <span class="stat-value" style="color: var(--accent-amber);">₹${stats.pendingPayment || 0}</span>
          </div>
        </div>

        <h3 style="margin-bottom: 12px;">Past Work History (${history.length})</h3>

        ${
          history.length === 0
            ? '<div class="empty-state"><div class="empty-icon">💰</div><h3>No completed work records yet.</h3></div>'
            : `
          <div class="jobs-grid">
            ${history
              .map((h) => {
                const job = h.job || {};
                return `
                <div class="job-card">
                  <div>
                    <div class="job-card-header">
                      <div>
                        <h4 style="font-weight: 700;">🌾 ${this.escapeHtml(job.crop || 'Farm Job')}</h4>
                        <span style="font-size: 0.85rem; color: var(--text-muted);">🔨 ${this.escapeHtml(job.workType || '')}</span>
                      </div>
                      <span class="payment-badge pay-${h.paymentStatus.toLowerCase()}">${h.paymentStatus}</span>
                    </div>
                    <div style="font-size: 0.85rem; margin-bottom: 8px;">
                      <div>📅 <strong>${this.escapeHtml(job.date || '')}</strong> • 📍 ${this.escapeHtml(job.village || '')}</div>
                      <div style="margin-top: 4px;">👨‍🌾 Farmer: <strong>${this.escapeHtml(job.farmerName || '')}</strong> (${this.escapeHtml(job.farmerPhone || '')})</div>
                      <div style="margin-top: 4px;">🎟️ Attendance: <strong>${h.attendance}</strong></div>
                    </div>
                  </div>
                  <div style="border-top: 1px dashed var(--border-color); padding-top: 8px; font-size: 0.95rem; font-weight: 700; color: var(--primary-800); display: flex; justify-content: space-between; align-items: center;">
                    <span>${h.paymentStatus === 'PAID' ? '✅ Paid Wage:' : '⏳ Pending Wage:'}</span>
                    <span style="color: ${h.paymentStatus === 'PAID' ? 'var(--primary-700)' : 'var(--accent-amber)'};">₹${h.wageEarned}</span>
                  </div>
                </div>
              `;
              })
              .join('')}
          </div>
        `
        }
      `;
    } catch (err) {
      tabContent.innerHTML = `<div class="alert-toast alert-error" style="position: static; transform: none; opacity: 1;">${err.message}</div>`;
    }
  },

  // ==========================================
  // FARMER VIEW & CONTROLLERS
  // ==========================================
  async renderFarmerView(container) {
    try {
      const res = await API.jobs.getMine();
      this.farmerJobs = res.jobs || [];

      // Calculate stats
      const activeJobs = this.farmerJobs.filter((j) => ['OPEN', 'FULL', 'IN_PROGRESS'].includes(j.status));
      const totalWorkersNeeded = activeJobs.reduce((sum, j) => sum + (j.workersRequired || 0), 0);
      const totalApplicants = this.farmerJobs.reduce((sum, j) => sum + ((j.applications || []).length), 0);

      container.innerHTML = `
        <div class="dashboard-header">
          <div>
            <h2 data-i18n="farmerDashboard">${window.I18n.t('farmerDashboard')}</h2>
            <p>Manage daily farm workers, attendance, and instant wage payments.</p>
          </div>
          <div class="header-actions">
            <button type="button" class="btn btn-ai" onclick="window.App.openAiModal()" aria-label="Create job with AI">
              <span data-i18n="createJobWithAi">✨ Create Job with AI</span>
            </button>
            <button type="button" class="btn btn-primary" onclick="window.App.openManualJobModal()" aria-label="Post new job manually">
              <span data-i18n="createJobManual">➕ Post New Job</span>
            </button>
          </div>
        </div>

        <!-- Farmer Stats Row -->
        <div class="stats-row">
          <div class="stat-card">
            <span class="stat-label">Active Job Postings</span>
            <span class="stat-value">${activeJobs.length}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Total Workers Needed</span>
            <span class="stat-value">${totalWorkersNeeded}</span>
          </div>
          <div class="stat-card">
            <span class="stat-label">Interested Workers (Applicants)</span>
            <span class="stat-value" style="color: var(--call-blue);">${totalApplicants}</span>
          </div>
        </div>

        <h3 style="margin-bottom: 16px;" data-i18n="myActiveJobs">${window.I18n.t('myActiveJobs')} (${this.farmerJobs.length})</h3>

        ${
          this.farmerJobs.length === 0
            ? `
          <div class="empty-state">
            <div class="empty-icon" aria-hidden="true">🌾</div>
            <h3 data-i18n="noFarmerJobs">${window.I18n.t('noFarmerJobs')}</h3>
            <button type="button" class="btn btn-ai" onclick="window.App.openAiModal()" style="margin-top: 16px;">
              ✨ Try Create Job with AI
            </button>
          </div>
        `
            : `
          <div style="display: flex; flex-direction: column; gap: 16px;">
            ${this.farmerJobs
              .map((job) => {
                const apps = job.applications || [];
                const atts = job.attendance || [];
                const pays = job.payments || [];
                const isCompleted = job.status === 'COMPLETED';

                return `
                <div class="job-card" style="border-left: 5px solid var(--primary-700);">
                  <div class="job-card-header">
                    <div>
                      <h3 class="job-crop">🌾 ${this.escapeHtml(job.crop)} - ${this.escapeHtml(job.workType)}</h3>
                      <span style="font-size: 0.85rem; color: var(--text-muted);">
                        📅 <strong>${this.escapeHtml(job.date)}</strong> (${this.escapeHtml(job.startTime || '07:00 AM')}) • 
                        📍 <strong>${this.escapeHtml(job.village)}</strong> • 💰 <strong>₹${job.wage}/day</strong>
                      </span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span class="job-status-pill status-${job.status}">${this.escapeHtml(job.status)}</span>
                      ${
                        !isCompleted
                          ? `
                        <button type="button" class="btn btn-secondary btn-sm" onclick="window.App.handleCompleteJob('${job.id}')" title="Complete Job">
                          ✓ Complete
                        </button>
                        <button type="button" class="btn btn-secondary btn-sm" onclick="window.App.handleCancelJob('${job.id}')" title="Cancel Job" style="color: #991b1b;">
                          ✕
                        </button>
                      `
                          : ''
                      }
                    </div>
                  </div>

                  ${
                    job.fieldLocation
                      ? `<p style="font-size: 0.85rem; color: var(--text-main); margin-bottom: 6px;"><strong>Field Location:</strong> ${this.escapeHtml(job.fieldLocation)}</p>`
                      : ''
                  }
                  ${
                    job.description
                      ? `<p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 10px;">${this.escapeHtml(job.description)}</p>`
                      : ''
                  }

                  <!-- Interested Workers & Attendance Panel -->
                  <div class="applicants-panel">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                      <strong style="font-size: 0.95rem; color: var(--primary-900);">
                        👥 ${window.I18n.t('applicants')} (${apps.length}) • Confirmed: ${job.confirmedCount || 0}/${job.workersRequired}
                      </strong>
                    </div>

                    ${
                      apps.length === 0
                        ? `<p style="font-size: 0.85rem; color: var(--text-light);">${window.I18n.t('noApplicants')}</p>`
                        : `
                      <div>
                        ${apps
                          .map((app) => {
                            const att = atts.find((a) => a.workerId === app.workerId);
                            const pay = pays.find((p) => p.workerId === app.workerId);
                            const isConfirmed = app.status === 'CONFIRMED';
                            const isPresent = att && att.status === 'PRESENT';
                            const isPaid = pay && pay.status === 'PAID';

                            return `
                            <div class="applicant-card">
                              <div class="applicant-info">
                                <span class="applicant-name">👩‍🌾 ${this.escapeHtml(app.workerName)}</span>
                                <span class="applicant-meta">📍 ${this.escapeHtml(app.workerVillage)} • 📞 ${this.escapeHtml(app.workerPhone)}</span>
                              </div>

                              <div class="applicant-controls">
                                <!-- Call & WhatsApp Worker -->
                                <a href="tel:${this.escapeHtml(app.workerPhone)}" class="btn btn-call btn-sm" style="padding: 4px 8px; font-size: 0.75rem;">
                                  📞 Call
                                </a>
                                <a href="https://wa.me/91${this.escapeHtml(app.workerPhone)}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm" style="padding: 4px 8px; font-size: 0.75rem;">
                                  💬 WA
                                </a>

                                <!-- Confirm/Reject button -->
                                ${
                                  !isConfirmed
                                    ? `
                                  <button type="button" class="btn btn-primary btn-sm" onclick="window.App.handleConfirmWorker('${job.id}', '${app.workerId}', 'CONFIRMED')">
                                    ✓ Confirm
                                  </button>
                                  <button type="button" class="btn btn-secondary btn-sm" onclick="window.App.handleConfirmWorker('${job.id}', '${app.workerId}', 'REJECTED')">
                                    ✕
                                  </button>
                                `
                                    : `
                                  <span class="attendance-badge" style="background: var(--status-open-bg); color: var(--status-open-text);">Confirmed ✓</span>
                                `
                                }

                                <!-- Attendance Controls -->
                                ${
                                  isConfirmed
                                    ? `
                                  <div style="display: flex; gap: 4px; border-left: 1px solid var(--border-color); padding-left: 6px;">
                                    <button type="button" class="btn btn-sm ${isPresent ? 'btn-primary' : 'btn-secondary'}" 
                                      style="padding: 4px 8px; font-size: 0.75rem;"
                                      onclick="window.App.handleMarkAttendance('${job.id}', '${app.workerId}', 'PRESENT')">
                                      ${isPresent ? '🟢 Present' : 'Mark Present'}
                                    </button>
                                    <button type="button" class="btn btn-sm ${att && att.status === 'ABSENT' ? 'btn-secondary' : 'btn-secondary'}" 
                                      style="padding: 4px 8px; font-size: 0.75rem; color: #991b1b;"
                                      onclick="window.App.handleMarkAttendance('${job.id}', '${app.workerId}', 'ABSENT')">
                                      ${att && att.status === 'ABSENT' ? '🔴 Absent' : 'Absent'}
                                    </button>
                                  </div>

                                  <!-- Payment Controls -->
                                  <div style="display: flex; gap: 4px; border-left: 1px solid var(--border-color); padding-left: 6px;">
                                    <button type="button" class="btn btn-sm ${isPaid ? 'btn-primary' : 'btn-secondary'}" 
                                      style="padding: 4px 8px; font-size: 0.75rem; background: ${isPaid ? '#15803d' : ''};"
                                      onclick="window.App.handleMarkPayment('${job.id}', '${app.workerId}', '${isPaid ? 'PENDING' : 'PAID'}')">
                                      ${isPaid ? '💳 Paid (₹' + (pay.amount || job.wage) + ')' : 'Mark Paid (₹' + job.wage + ')'}
                                    </button>
                                  </div>
                                `
                                    : ''
                                }
                              </div>
                            </div>
                          `;
                          })
                          .join('')}
                      </div>
                    `
                    }
                  </div>
                </div>
              `;
              })
              .join('')}
          </div>
        `
        }
      `;
    } catch (err) {
      container.innerHTML = `<div class="alert-toast alert-error" style="position: static; transform: none; opacity: 1;">${err.message}</div>`;
    }
  },

  // ==========================================
  // AI JOB CREATION WORKFLOW (TELUGU & ENGLISH)
  // ==========================================
  openAiModal() {
    const modal = document.getElementById('ai-job-modal');
    if (!modal) return;
    document.getElementById('ai-prompt-section').style.display = 'block';
    document.getElementById('ai-review-section').style.display = 'none';
    modal.classList.add('active');
    document.getElementById('ai-prompt-input').focus();
  },

  setAiPrompt(type) {
    const input = document.getElementById('ai-prompt-input');
    if (!input) return;

    if (type === 'telugu_paddy') {
      input.value = 'రేపు ఉదయం 10 మంది కావాలి వరి కోతకు. ఒక్కొక్కరికి రోజుకు 600 రూపాయలు ఇస్తాను. రామాలయం దగ్గర పొలం.';
    } else if (type === 'telugu_cotton') {
      input.value = 'ఎల్లుండి ఉదయం 8 మంది కావాలి ప్రత్తి తీత కోసం. రోజుకు 650 కూలీ, గొల్లపూడి బైపాస్ రోడ్డు దగ్గర.';
    } else if (type === 'english_chilli') {
      input.value = 'I need 6 workers tomorrow morning for chilli plucking near the primary school in Kankipadu. Daily wage is 700 rupees with lunch.';
    } else if (type === 'english_maize') {
      input.value = 'I need 10 workers tomorrow morning for maize planting near South Canal Bank in Gollapudi. Daily wage is 600 rupees per worker.';
    }
  },

  async handleAiExtract() {
    const input = document.getElementById('ai-prompt-input');
    const promptText = input.value.trim();

    if (!promptText) {
      this.showToast('Please enter or select a voice/text prompt in Telugu or English.', 'error');
      return;
    }

    const btn = document.getElementById('btn-extract-ai');
    btn.disabled = true;
    btn.innerHTML = '⏳ Analyzing Natural Language with AI...';

    try {
      const res = await API.ai.createJob(promptText);
      const job = res.extractedJob;

      // Populate review/edit fields
      document.getElementById('ai-crop').value = job.crop || '';
      document.getElementById('ai-workType').value = job.workType || '';
      document.getElementById('ai-date').value = job.date || '';
      document.getElementById('ai-startTime').value = job.startTime || '07:00 AM';
      document.getElementById('ai-workersRequired').value = job.workersRequired || 5;
      document.getElementById('ai-wage').value = job.wage || 600;
      document.getElementById('ai-village').value = job.village || (this.currentUser ? this.currentUser.village : 'Kankipadu');
      document.getElementById('ai-fieldLocation').value = job.fieldLocation || '';
      document.getElementById('ai-description').value = job.description || promptText;

      // Switch to review section
      document.getElementById('ai-prompt-section').style.display = 'none';
      document.getElementById('ai-review-section').style.display = 'block';
      this.showToast('Job parameters extracted! Please review and confirm before publishing.', 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<span>' + window.I18n.t('aiExtractBtn') + '</span>';
    }
  },

  backToAiPrompt() {
    document.getElementById('ai-prompt-section').style.display = 'block';
    document.getElementById('ai-review-section').style.display = 'none';
  },

  async handlePublishAiJob(event) {
    event.preventDefault();

    const submitBtn = document.getElementById('btn-submit-ai-job');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Publishing...';
    }

    const jobData = {
      crop: document.getElementById('ai-crop').value,
      workType: document.getElementById('ai-workType').value,
      date: document.getElementById('ai-date').value,
      startTime: document.getElementById('ai-startTime').value,
      workersRequired: parseInt(document.getElementById('ai-workersRequired').value, 10),
      wage: parseFloat(document.getElementById('ai-wage').value),
      village: document.getElementById('ai-village').value,
      fieldLocation: document.getElementById('ai-fieldLocation').value,
      description: document.getElementById('ai-description').value
    };

    try {
      const res = await API.jobs.create(jobData);
      this.showToast(res.message || 'Job published successfully!', 'success');
      this.closeModals();
      await this.renderCurrentView();
    } catch (err) {
      this.showToast(err.message, 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = window.I18n.t('publishJobBtn');
      }
    }
  },

  // ==========================================
  // MANUAL JOB CREATION & EDITING
  // ==========================================
  openManualJobModal(jobToEdit = null) {
    const modal = document.getElementById('manual-job-modal');
    const form = document.getElementById('manual-job-form');
    if (!modal || !form) return;

    if (jobToEdit) {
      document.getElementById('manual-job-id').value = jobToEdit.id;
      document.getElementById('manual-crop').value = jobToEdit.crop;
      document.getElementById('manual-workType').value = jobToEdit.workType;
      document.getElementById('manual-date').value = jobToEdit.date;
      document.getElementById('manual-startTime').value = jobToEdit.startTime || '07:00 AM';
      document.getElementById('manual-workersRequired').value = jobToEdit.workersRequired;
      document.getElementById('manual-wage').value = jobToEdit.wage;
      document.getElementById('manual-village').value = jobToEdit.village;
      document.getElementById('manual-fieldLocation').value = jobToEdit.fieldLocation || '';
      document.getElementById('manual-description').value = jobToEdit.description || '';
    } else {
      form.reset();
      document.getElementById('manual-job-id').value = '';
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      document.getElementById('manual-date').value = tomorrow.toISOString().split('T')[0];
      if (this.currentUser) {
        document.getElementById('manual-village').value = this.currentUser.village || 'Kankipadu';
      }
    }

    modal.classList.add('active');
  },

  async handleManualJobSubmit(event) {
    event.preventDefault();

    const jobId = document.getElementById('manual-job-id').value;
    const jobData = {
      crop: document.getElementById('manual-crop').value,
      workType: document.getElementById('manual-workType').value,
      date: document.getElementById('manual-date').value,
      startTime: document.getElementById('manual-startTime').value,
      workersRequired: parseInt(document.getElementById('manual-workersRequired').value, 10),
      wage: parseFloat(document.getElementById('manual-wage').value),
      village: document.getElementById('manual-village').value,
      fieldLocation: document.getElementById('manual-fieldLocation').value,
      description: document.getElementById('manual-description').value
    };

    try {
      if (jobId) {
        await API.jobs.update(jobId, jobData);
        this.showToast('Job updated successfully!', 'success');
      } else {
        await API.jobs.create(jobData);
        this.showToast('Job published successfully!', 'success');
      }
      this.closeModals();
      await this.renderCurrentView();
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  // ==========================================
  // FARMER ACTIONS (CONFIRM, ATTENDANCE, PAYMENT, COMPLETE)
  // ==========================================
  async handleConfirmWorker(jobId, workerId, status) {
    try {
      const res = await API.jobs.confirmWorker(jobId, workerId, status);
      this.showToast(res.message, 'success');
      await this.renderCurrentView();
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  async handleMarkAttendance(jobId, workerId, status) {
    try {
      const res = await API.jobs.setAttendance(jobId, workerId, status);
      this.showToast(res.message, 'success');
      await this.renderCurrentView();
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  async handleMarkPayment(jobId, workerId, status) {
    try {
      const res = await API.jobs.setPayment(jobId, workerId, status);
      this.showToast(res.message, 'success');
      await this.renderCurrentView();
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  async handleCompleteJob(jobId) {
    if (!confirm('Are you sure you want to mark this job as COMPLETED?')) return;
    try {
      const res = await API.jobs.complete(jobId);
      this.showToast(res.message, 'success');
      await this.renderCurrentView();
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  async handleCancelJob(jobId) {
    if (!confirm('Are you sure you want to cancel this job?')) return;
    try {
      const res = await API.jobs.cancel(jobId);
      this.showToast(res.message, 'success');
      await this.renderCurrentView();
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  // ==========================================
  // AUTH MODALS & FORMS
  // ==========================================
  openAuthModal(tab = 'login') {
    const modal = document.getElementById('auth-modal');
    if (!modal) return;
    this.switchAuthTab(tab);
    modal.classList.add('active');
  },

  switchAuthTab(tab) {
    const loginForm = document.getElementById('login-form');
    const regForm = document.getElementById('register-form');
    const tabLogin = document.getElementById('tab-login');
    const tabReg = document.getElementById('tab-register');

    if (tab === 'login') {
      loginForm.style.display = 'block';
      regForm.style.display = 'none';
      tabLogin.classList.add('btn-primary');
      tabLogin.classList.remove('btn-secondary');
      tabReg.classList.add('btn-secondary');
      tabReg.classList.remove('btn-primary');
    } else {
      loginForm.style.display = 'none';
      regForm.style.display = 'block';
      tabReg.classList.add('btn-primary');
      tabReg.classList.remove('btn-secondary');
      tabLogin.classList.add('btn-secondary');
      tabLogin.classList.remove('btn-primary');
    }
  },

  async handleLogin(event) {
    event.preventDefault();
    const identifier = document.getElementById('login-identifier').value.trim();
    const password = document.getElementById('login-password').value;

    try {
      const res = await API.auth.login(identifier, password);
      this.currentUser = res.user;
      this.showToast('Login successful!', 'success');
      this.closeModals();
      this.updateAuthNav();
      await this.renderCurrentView();
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  async handleRegister(event) {
    event.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const role = document.getElementById('reg-role').value;
    const village = document.getElementById('reg-village').value;
    const phone = document.getElementById('reg-phone').value.trim();
    const password = document.getElementById('reg-password').value;

    try {
      const res = await API.auth.register({ name, role, village, phone, password });
      this.currentUser = res.user;
      this.showToast('Account registered successfully!', 'success');
      this.closeModals();
      this.updateAuthNav();
      await this.renderCurrentView();
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  // Modal & Toast Helpers
  closeModals() {
    document.querySelectorAll('.modal-overlay').forEach((m) => m.classList.remove('active'));
  },

  showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = `alert-toast alert-${type} active`;

    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.remove('active');
    }, 4000);
  },

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
};

window.App = App;

// Bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.App.init();
});
