/* ==========================================================================
   Smart Waste Collection System - Central Orchestrator & Router (app.js)
   ========================================================================= */

document.addEventListener('DOMContentLoaded', () => {
  // --- Initialize Engines & Classes ---
  window.chartsEngine = new SmartWasteCharts();
  
  // Cache references to map instances
  window.activeMaps = {
    officer: new SmartWasteMap('officerMap'),
    worker: null // Lazy loaded when worker selects ID
  };

  // --- UI Elements Cache ---
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const roleSelector = document.getElementById('globalRoleSelector');
  const navLinks = document.querySelectorAll('.nav-link-route');
  const pages = document.querySelectorAll('.page-panel');
  const toastContainer = document.getElementById('toastContainer');
  const notificationCount = document.getElementById('notificationCount');
  const notificationList = document.getElementById('notificationList');

  // --- State Tracker ---
  let currentRole = 'citizen';
  let activeWorkerId = 'W-101';
  let simulationActive = false;

  // ==========================================================================
  // 1. Client-Side SPA Router
  // ==========================================================================
  function navigateTo(targetId) {
    // Hide all pages first
    pages.forEach(p => {
      p.classList.remove('active');
    });

    // Remove active state from nav links
    navLinks.forEach(l => {
      l.classList.remove('active');
    });

    // Find target page
    const targetPage = document.getElementById(targetId);
    if (targetPage) {
      targetPage.classList.add('active');
      
      // Update nav link selection
      const matchingLink = document.querySelector(`.nav-link-route[data-target="${targetId}"]`);
      if (matchingLink) matchingLink.classList.add('active');

      // Scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // Trigger lazy layouts on route activation
      handlePageTransitions(targetId);
    }
  }

  // Handle panel swaps and initializations
  function handlePageTransitions(pageId) {
    if (pageId === 'officerPage') {
      // Re-trigger Leaflet rendering and bounds checking
      if (window.activeMaps.officer) {
        setTimeout(() => {
          window.activeMaps.officer.map.invalidateSize();
          window.activeMaps.officer.render();
        }, 100);
      }
      // Re-trigger stats card updates & charts animations
      updateOfficerStats();
      window.chartsEngine.updateCharts();
    } else if (pageId === 'workerPage') {
      loadWorkerWorkspace();
    } else if (pageId === 'analyticsPage') {
      setTimeout(() => {
        window.chartsEngine.updateCharts();
      }, 100);
      updateAnalyticsTables();
    }
  }

  // Router Nav Bindings
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = link.getAttribute('data-target');
      navigateTo(target);
    });
  });

  // Hero CTAs Routing
  window.quickNavigate = function(pageId, role = null) {
    if (role) {
      roleSelector.value = role;
      roleSelector.dispatchEvent(new Event('change'));
    }
    navigateTo(pageId);
  };

  // ==========================================================================
  // 2. Dynamic Dark/Light Theme Handler
  // ==========================================================================
  function toggleTheme() {
    const currentTheme = document.body.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('SMART_WASTE_THEME', newTheme);
    
    // Toggle icons
    if (newTheme === 'dark') {
      themeIcon.classList.remove('bi-moon-stars-fill');
      themeIcon.classList.add('bi-sun-fill');
      showToast('Dark Mode Activated', 'Sleek interface optimized for command operations.', 'primary');
    } else {
      themeIcon.classList.remove('bi-sun-fill');
      themeIcon.classList.add('bi-moon-stars-fill');
      showToast('Light Mode Activated', 'High contrast interface for outdoor field operations.', 'primary');
    }

    // Refresh Map Tiles (leaflet tile filters shift automatically via css variables)
    // Refresh chart colors
    window.chartsEngine.switchTheme(newTheme);
  }

  // Init Theme from storage
  const savedTheme = localStorage.getItem('SMART_WASTE_THEME') || 'light';
  document.body.setAttribute('data-theme', savedTheme);
  if (savedTheme === 'dark') {
    themeIcon.classList.remove('bi-moon-stars-fill');
    themeIcon.classList.add('bi-sun-fill');
  }
  themeToggle.addEventListener('click', toggleTheme);

  // ==========================================================================
  // 3. Simulated Authentication & Role Switching
  // ==========================================================================
  roleSelector.addEventListener('change', (e) => {
    const newRole = e.target.value;
    currentRole = newRole;

    // Show/Hide Role-Based Header controls or indicators
    const roleBadge = document.getElementById('currentRoleBadge');
    if (roleBadge) {
      roleBadge.textContent = newRole.charAt(0).toUpperCase() + newRole.slice(1) + ' Session';
      roleBadge.className = `badge bg-opacity-10 text-uppercase text-decoration-none px-3 py-2 `;
      if (newRole === 'officer') roleBadge.classList.add('bg-primary', 'text-primary');
      if (newRole === 'worker') roleBadge.classList.add('bg-success', 'text-success');
      if (newRole === 'citizen') roleBadge.classList.add('bg-purple', 'text-purple');
    }

    // Adjust Nav Items Visibility dynamically to show authority
    const restrictedNavItems = document.querySelectorAll('.restricted-nav');
    restrictedNavItems.forEach(item => {
      const allowedRoles = item.getAttribute('data-roles').split(',');
      if (allowedRoles.includes(newRole)) {
        item.classList.remove('d-none');
      } else {
        item.classList.add('d-none');
      }
    });

    showToast('Role Switched', `Logged in successfully as ${newRole.toUpperCase()}.`, 'primary');
  });
  // Trigger initial change
  roleSelector.dispatchEvent(new Event('change'));

  // ==========================================================================
  // 4. Citizen Portal Modules (House Search, Complaints)
  // ==========================================================================
  
  // Search House ID
  const searchHouseBtn = document.getElementById('searchHouseBtn');
  const citizenHouseIdInput = document.getElementById('citizenHouseId');
  const houseDetailsCard = document.getElementById('houseDetailsCard');

  if (searchHouseBtn) {
    searchHouseBtn.addEventListener('click', performHouseSearch);
  }

  function performHouseSearch() {
    const rawId = citizenHouseIdInput.value.trim().toUpperCase();
    if (!rawId) {
      alert("Please enter a valid House ID.");
      return;
    }

    const house = db.getHouse(rawId);
    if (!house) {
      alert(`House ID "${rawId}" not found in database. Pre-populated smart keys are H-101 through H-305.`);
      return;
    }

    // Unhide details panel
    houseDetailsCard.classList.remove('d-none');
    
    // Fill fields
    document.getElementById('detHouseId').textContent = house.id;
    document.getElementById('detOwnerName').textContent = house.name;
    document.getElementById('detAddress').textContent = house.address;
    document.getElementById('detWard').textContent = house.ward;
    document.getElementById('detLastCollected').textContent = house.lastCollected || 'Not collected today';
    
    // Configure status bubble
    const statusBubble = document.getElementById('detStatusBadge');
    statusBubble.textContent = house.status;
    statusBubble.className = 'badge-status ';
    if (house.status === 'Completed') statusBubble.classList.add('success');
    else if (house.status === 'Missed') statusBubble.classList.add('danger');
    else statusBubble.classList.add('warning');

    // Load complaint timeline
    loadComplaintTimeline(house.id);
  }

  // Quick citizen confirm receipt
  window.confirmCitizenCollection = function() {
    const houseId = document.getElementById('detHouseId').textContent;
    if (!houseId) return;

    db.addNotification('Citizen Verified', `Household ${houseId} confirmed garbage collection received.`, 'success');
    showToast('Collection Verified', 'Thank you! Your confirmation has been recorded.', 'success');
    performHouseSearch(); // Reload
  };

  // Complaint Filing
  const complaintForm = document.getElementById('complaintForm');
  if (complaintForm) {
    complaintForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const houseId = document.getElementById('compHouseId').value.trim().toUpperCase();
      const type = document.getElementById('compType').value;
      const details = document.getElementById('compDetail').value.trim();

      const house = db.getHouse(houseId);
      if (!house) {
        alert(`House ID "${houseId}" not found. Verify your House ID (e.g. H-102).`);
        return;
      }

      const ticket = db.fileComplaint(house.id, type, details);
      if (ticket) {
        showToast('Complaint Submitted', `Ticket ${ticket.id} registered for ${houseId}.`, 'danger');
        complaintForm.reset();
        
        // If searched house is this house, reload view
        if (citizenHouseIdInput.value.trim().toUpperCase() === house.id) {
          performHouseSearch();
        }

        // Auto trigger dashboard maps refresh
        if (window.activeMaps.officer) window.activeMaps.officer.render();
      }
    });
  }

  function loadComplaintTimeline(houseId) {
    const timelineContainer = document.getElementById('complaintTimeline');
    if (!timelineContainer) return;

    timelineContainer.innerHTML = '';
    const complaints = db.getComplaints().filter(c => c.houseId === houseId);

    if (complaints.length === 0) {
      timelineContainer.innerHTML = `
        <div class="text-center py-3 text-muted">
          <i class="bi bi-shield-check text-success fs-3"></i>
          <p class="mb-0 mt-2" style="font-size: 0.85rem;">No active complaint tickets recorded for this house.</p>
        </div>
      `;
      return;
    }

    complaints.forEach(c => {
      const isResolved = c.status === 'Resolved';
      const item = document.createElement('div');
      item.className = `timeline-item ${isResolved ? 'completed' : 'pending'}`;
      item.innerHTML = `
        <div class="timeline-time">${c.timestamp}</div>
        <div class="timeline-title">${c.type} <span class="badge ${isResolved ? 'bg-success' : 'bg-warning'} ms-2" style="font-size: 0.65rem;">${c.status}</span></div>
        <p class="mb-1 text-secondary" style="font-size: 0.8rem;">${c.detail}</p>
        ${isResolved ? `<p class="mb-0 text-success" style="font-size: 0.75rem;"><i class="bi bi-check-circle"></i> Resolved: ${c.resolvedTime}</p>` : ''}
      `;
      timelineContainer.appendChild(item);
    });
  }

  // ==========================================================================
  // 5. Worker Portal Dashboard (ID Selection, Map Routing, Simulation)
  // ==========================================================================
  const workerSelect = document.getElementById('workerSelect');
  const startRouteBtn = document.getElementById('startRouteBtn');
  const stopRouteBtn = document.getElementById('stopRouteBtn');

  if (workerSelect) {
    workerSelect.addEventListener('change', (e) => {
      activeWorkerId = e.target.value;
      loadWorkerWorkspace();
    });
  }

  function loadWorkerWorkspace() {
    const worker = db.getWorker(activeWorkerId);
    if (!worker) return;

    // Fill titles
    document.getElementById('workerNameDisplay').textContent = worker.name;
    document.getElementById('workerWardDisplay').textContent = worker.ward;

    // Populate route checklists
    const list = document.getElementById('workerRouteList');
    if (!list) return;

    list.innerHTML = '';
    const allHouses = db.getHouses();
    const assignedHouses = worker.housesAssigned.map(id => allHouses.find(h => h.id === id)).filter(Boolean);

    let completedCount = 0;

    assignedHouses.forEach(h => {
      const isCollected = h.status === 'Completed';
      if (isCollected) completedCount++;

      const item = document.createElement('div');
      item.className = `d-flex align-items-center justify-content-between p-3 border-bottom ${isCollected ? 'bg-light bg-opacity-25' : ''}`;
      item.innerHTML = `
        <div>
          <div class="fw-bold text-primary">${h.id}</div>
          <div style="font-size: 0.8rem; color: var(--text-secondary);">${h.name} - ${h.address}</div>
        </div>
        <div>
          ${isCollected 
            ? `<span class="badge-status success"><i class="bi bi-check2-circle"></i> Collected</span>` 
            : `<button class="btn btn-sm btn-outline-success border-2 rounded-3 px-3 fw-bold" onclick="manuallyCollectBin('${h.id}')">Collect</button>`
          }
        </div>
      `;
      list.appendChild(item);
    });

    // Update worker progress percentage
    const pct = assignedHouses.length > 0 ? Math.round((completedCount / assignedHouses.length) * 100) : 0;
    document.getElementById('workerProgressPct').textContent = pct + '%';
    document.getElementById('workerProgressBar').style.width = pct + '%';

    // Lazy load or refresh worker maps
    if (!window.activeMaps.worker) {
      window.activeMaps.worker = new SmartWasteMap('workerMap', { wardFilter: worker.ward });
    } else {
      window.activeMaps.worker.wardFilter = worker.ward;
      setTimeout(() => {
        window.activeMaps.worker.map.invalidateSize();
        window.activeMaps.worker.render();
      }, 100);
    }
  }

  // Action for manual single bin marking
  window.manuallyCollectBin = function(houseId) {
    const success = db.markHouseCollected(houseId, activeWorkerId);
    if (success) {
      showToast('Bin Collected', `Household ${houseId} waste collection registered.`, 'success');
      loadWorkerWorkspace();
      // Sync officer map if it exists
      if (window.activeMaps.officer) window.activeMaps.officer.render();
    }
  };

  // GPS Simulation triggers
  if (startRouteBtn) {
    startRouteBtn.addEventListener('click', () => {
      if (!window.activeMaps.worker) return;

      simulationActive = true;
      startRouteBtn.disabled = true;
      stopRouteBtn.disabled = false;
      workerSelect.disabled = true;

      showToast('Simulation Started', 'Truck GPS active. Transmitting telemetry to central hub.', 'success');

      window.activeMaps.worker.startSimulation(activeWorkerId, (isFinished, house, progress) => {
        if (isFinished) {
          simulationActive = false;
          startRouteBtn.disabled = false;
          stopRouteBtn.disabled = true;
          workerSelect.disabled = false;
          loadWorkerWorkspace();
          if (window.activeMaps.officer) window.activeMaps.officer.render();
        } else {
          // Update items on screen
          loadWorkerWorkspace();
        }
      });
    });
  }

  if (stopRouteBtn) {
    stopRouteBtn.addEventListener('click', () => {
      if (window.activeMaps.worker) {
        window.activeMaps.worker.stopSimulation();
      }
      simulationActive = false;
      startRouteBtn.disabled = false;
      stopRouteBtn.disabled = true;
      workerSelect.disabled = false;
      showToast('Simulation Suspended', 'Truck GPS paused. Field units standby.', 'warning');
    });
  }

  // ==========================================================================
  // 6. Officer Operations Dashboard (KPI counters & Action trackers)
  // ==========================================================================
  function updateOfficerStats() {
    const stats = db.getStats();
    
    // KPI Cards
    const kpiHouses = document.getElementById('kpiTotalHouses');
    const kpiActive = document.getElementById('kpiActiveWorkers');
    const kpiCompleted = document.getElementById('kpiCompletedCollections');
    const kpiMissed = document.getElementById('kpiMissedPickups');

    if (kpiHouses) kpiHouses.textContent = stats.totalHouses;
    if (kpiActive) kpiActive.textContent = stats.activeWorkers;
    if (kpiCompleted) kpiCompleted.textContent = stats.completed;
    if (kpiMissed) kpiMissed.textContent = stats.missed;

    // Ward Progress Ticker Cards
    const wardContainer = document.getElementById('wardProgressContainer');
    if (wardContainer) {
      wardContainer.innerHTML = '';
      Object.keys(stats.wardStats).forEach(wKey => {
        const wData = stats.wardStats[wKey];
        const card = document.createElement('div');
        card.className = 'col-md-4 mb-3';
        card.innerHTML = `
          <div class="dashboard-card h-100 p-3">
            <div class="d-flex justify-content-between mb-2">
              <span class="fw-bold">${wKey}</span>
              <span class="text-primary fw-bold">${wData.percentage}%</span>
            </div>
            <div class="progress mb-2" style="height: 6px;">
              <div class="progress-bar bg-success" style="width: ${wData.percentage}%"></div>
            </div>
            <div class="d-flex justify-content-between text-muted" style="font-size: 0.75rem;">
              <span>Bins: ${wData.completed}/${wData.total}</span>
              <span>Missed Alerts: ${wData.missed}</span>
            </div>
          </div>
        `;
        wardContainer.appendChild(card);
      });
    }

    // Complaints ticket table overview
    const tableBody = document.getElementById('officerComplaintsTable');
    if (tableBody) {
      tableBody.innerHTML = '';
      const complaints = db.getComplaints().slice(0, 5); // top 5
      
      if (complaints.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" class="text-center text-muted">No tickets logged</td></tr>`;
        return;
      }

      complaints.forEach(c => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong class="text-primary">${c.id}</strong></td>
          <td>${c.houseId}</td>
          <td>${c.type}</td>
          <td>${c.timestamp}</td>
          <td>
            <span class="badge-status ${c.status === 'Resolved' ? 'success' : (c.status === 'Pending' ? 'danger' : 'warning')}">
              ${c.status}
            </span>
          </td>
          <td>
            ${c.status !== 'Resolved' 
              ? `<button class="btn btn-sm btn-premium" onclick="officerQuickResolve('${c.id}')">Resolve</button>` 
              : `<span class="text-muted" style="font-size: 0.75rem;">Resolved</span>`
            }
          </td>
        `;
        tableBody.appendChild(tr);
      });
    }
  }

  // Quick Resolve trigger from officer dashboard
  window.officerQuickResolve = function(ticketId) {
    const success = db.updateComplaintStatus(ticketId, 'Resolved');
    if (success) {
      showToast('Ticket Resolved', `Complaint ${ticketId} has been successfully closed.`, 'success');
      updateOfficerStats();
      if (window.activeMaps.officer) window.activeMaps.officer.render();
      window.chartsEngine.updateCharts();
    }
  };

  // ==========================================================================
  // 7. Dynamic Reports & Analytics Page
  // ==========================================================================
  function updateAnalyticsTables() {
    const complaintList = document.getElementById('analyticComplaintsList');
    if (complaintList) {
      complaintList.innerHTML = '';
      const complaints = db.getComplaints();

      complaints.forEach(c => {
        const div = document.createElement('div');
        div.className = 'd-flex align-items-center justify-content-between p-3 border-bottom';
        div.innerHTML = `
          <div>
            <div class="fw-bold">${c.id} - ${c.type}</div>
            <div class="text-muted" style="font-size: 0.8rem;">House: ${c.houseId} | Ward: ${c.ward} | Filed: ${c.timestamp}</div>
            <p class="mb-0 mt-1" style="font-size: 0.85rem; color: var(--text-primary);">${c.detail}</p>
          </div>
          <div>
            <span class="badge-status ${c.status === 'Resolved' ? 'success' : (c.status === 'Pending' ? 'danger' : 'warning')}">
              ${c.status}
            </span>
          </div>
        `;
        complaintList.appendChild(div);
      });
    }

    const workerList = document.getElementById('analyticWorkerList');
    if (workerList) {
      workerList.innerHTML = '';
      const workers = db.getWorkers();

      workers.forEach(w => {
        const div = document.createElement('div');
        div.className = 'd-flex align-items-center justify-content-between p-3 border-bottom';
        div.innerHTML = `
          <div class="d-flex align-items-center gap-3">
            <span style="font-size: 1.5rem;">${w.avatar}</span>
            <div>
              <div class="fw-bold">${w.name} (${w.id})</div>
              <div class="text-muted" style="font-size: 0.8rem;">Assigned: ${w.ward} | Bins: ${w.housesAssigned.length}</div>
            </div>
          </div>
          <div class="text-end">
            <div class="fw-bold text-success">${w.efficiency}% Efficiency</div>
            <div class="text-muted" style="font-size: 0.75rem;">Status: <span class="text-primary">${w.status}</span></div>
          </div>
        `;
        workerList.appendChild(div);
      });
    }
  }

  // CSV Report Generator Exporter
  window.exportCSVReport = function(type) {
    let csvContent = "data:text/csv;charset=utf-8,";
    let filename = "smart-waste-report.csv";

    if (type === 'houses') {
      csvContent += "HouseID,OwnerName,Address,Ward,CollectionStatus,LastCollectedTime\n";
      db.getHouses().forEach(h => {
        csvContent += `"${h.id}","${h.name}","${h.address}","${h.ward}","${h.status}","${h.lastCollected || ''}"\n`;
      });
      filename = "municipal-houses-status.csv";
    } else if (type === 'complaints') {
      csvContent += "ComplaintID,HouseID,Ward,ComplaintType,Description,Timestamp,Status,ResolvedTimestamp\n";
      db.getComplaints().forEach(c => {
        csvContent += `"${c.id}","${c.houseId}","${c.ward}","${c.type}","${c.detail}","${c.timestamp}","${c.status}","${c.resolvedTime || ''}"\n`;
      });
      filename = "complaint-tickets-log.csv";
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('CSV Exported', `File ${filename} downloaded successfully.`, 'success');
  };

  // PDF Exporter Trigger
  window.exportPDFReport = function() {
    window.print();
  };

  // ==========================================================================
  // 8. Notifications and Events Listeners
  // ==========================================================================
  function refreshNotificationsList() {
    const list = db.getNotifications();
    
    // Count unread (e.g. top 5)
    if (notificationCount) {
      notificationCount.textContent = list.length;
      notificationCount.style.display = list.length > 0 ? 'inline-block' : 'none';
    }

    if (notificationList) {
      notificationList.innerHTML = '';
      
      if (list.length === 0) {
        notificationList.innerHTML = `<li><span class="dropdown-item text-center text-muted">No alerts logged</span></li>`;
        return;
      }

      list.slice(0, 6).forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `
          <a class="dropdown-item py-2 px-3 border-bottom d-flex flex-column" href="#">
            <div class="d-flex justify-content-between mb-1">
              <span class="fw-bold text-${item.type}" style="font-size: 0.85rem;">${item.title}</span>
              <span class="text-muted" style="font-size: 0.7rem;">${item.time}</span>
            </div>
            <span class="text-wrap" style="font-size: 0.75rem; max-width: 250px; color: var(--text-secondary);">${item.text}</span>
          </a>
        `;
        notificationList.appendChild(li);
      });

      // Add a reset trigger
      const clearLi = document.createElement('li');
      clearLi.innerHTML = `
        <div class="text-center py-2">
          <button class="btn btn-sm btn-link text-decoration-none fw-bold" onclick="resetNotificationsDB()" style="font-size: 0.75rem;">Clear All Alerts</button>
        </div>
      `;
      notificationList.appendChild(clearLi);
    }
  }

  window.resetNotificationsDB = function() {
    db.state.notifications = [];
    db.save();
    refreshNotificationsList();
    showToast('Alerts Cleared', 'Notifications ledger flushed successfully.', 'primary');
  };

  // Custom DB events listeners to link worker collects with officer counters
  window.addEventListener('waste_db_notification', (e) => {
    const { title, text, type } = e.detail;
    showToast(title, text, type);
    refreshNotificationsList();
    
    // Dynamic refresh dashboard indicators
    updateOfficerStats();
  });

  // Dynamic UI Toasters
  function showToast(title, text, type = 'primary') {
    const toast = document.createElement('div');
    toast.className = `toast-custom show`;
    
    let borderClr = 'var(--color-primary)';
    let icon = 'ℹ️';

    if (type === 'success') {
      borderClr = 'var(--color-success)';
      icon = '✅';
    } else if (type === 'danger') {
      borderClr = 'var(--color-danger)';
      icon = '🚨';
    } else if (type === 'warning') {
      borderClr = 'var(--color-warning)';
      icon = '⚠️';
    }

    toast.style.borderLeftColor = borderClr;
    toast.innerHTML = `
      <div style="font-size: 1.4rem;">${icon}</div>
      <div>
        <h6 class="mb-0 fw-bold" style="font-size: 0.9rem;">${title}</h6>
        <p class="mb-0 mt-1 text-secondary" style="font-size: 0.75rem;">${text}</p>
      </div>
    `;

    toastContainer.appendChild(toast);
    
    // Slide out after 3.5s
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        toastContainer.removeChild(toast);
      }, 300);
    }, 3500);
  }

  // --- Initial Data Loadouts ---
  updateOfficerStats();
  refreshNotificationsList();
  navigateTo('homePage');
});
