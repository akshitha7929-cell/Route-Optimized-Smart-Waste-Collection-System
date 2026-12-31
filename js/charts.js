/* ==========================================================================
   Smart Waste Collection System - Interactive Analytics & Charts (charts.js)
   ========================================================================== */

class SmartWasteCharts {
  constructor() {
    this.instances = {};
    this.theme = document.body.getAttribute('data-theme') || 'light';
    this.init();
  }

  // Common styles matching light and dark themes
  getChartColors() {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    
    return {
      textColor: isDark ? '#9ca3af' : '#64748b',
      gridColor: isDark ? '#1f2937' : '#edf1f7',
      primaryColor: isDark ? '#38bdf8' : '#0284c7',
      successColor: isDark ? '#34d399' : '#10b981',
      warningColor: isDark ? '#fbbf24' : '#f59e0b',
      dangerColor: isDark ? '#f87171' : '#ef4444',
      primaryGradientStart: isDark ? 'rgba(56, 189, 248, 0.4)' : 'rgba(2, 132, 199, 0.3)',
      primaryGradientEnd: isDark ? 'rgba(56, 189, 248, 0)' : 'rgba(2, 132, 199, 0)'
    };
  }

  init() {
    this.renderWardChart();
    this.renderWeeklyVolumeChart();
    this.renderWorkerPerformanceChart();
  }

  renderWardChart() {
    const ctx = document.getElementById('wardCompletionChart');
    if (!ctx) return;

    const colors = this.getChartColors();
    const stats = db.getStats();
    const wards = Object.keys(stats.wardStats);
    const percentages = wards.map(w => stats.wardStats[w].percentage);

    this.instances.wardChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: wards,
        datasets: [{
          label: 'Completion %',
          data: percentages,
          backgroundColor: [colors.primaryColor, colors.successColor, colors.warningColor],
          borderRadius: 8,
          borderWidth: 0,
          barThickness: 32
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            titleFont: { family: 'Outfit', size: 14, weight: 'bold' },
            bodyFont: { family: 'Outfit', size: 13 },
            padding: 12,
            cornerRadius: 8
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.textColor, font: { family: 'Outfit', size: 12 } }
          },
          y: {
            max: 100,
            grid: { color: colors.gridColor },
            ticks: { color: colors.textColor, font: { family: 'Outfit', size: 12 }, callback: (v) => v + '%' }
          }
        }
      }
    });
  }

  renderWeeklyVolumeChart() {
    const ctx = document.getElementById('weeklyVolumeChart');
    if (!ctx) return;

    const colors = this.getChartColors();
    const history = db.getWeeklyHistory();

    // Canvas gradient for area fill
    const canvasContext = ctx.getContext('2d');
    const gradient = canvasContext.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, colors.primaryGradientStart);
    gradient.addColorStop(1, colors.primaryGradientEnd);

    this.instances.weeklyChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: history.days,
        datasets: [{
          label: 'Waste Volume (Tons)',
          data: history.weights,
          borderColor: colors.primaryColor,
          backgroundColor: gradient,
          fill: true,
          tension: 0.4,
          borderWidth: 3,
          pointBackgroundColor: colors.primaryColor,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            titleFont: { family: 'Outfit', size: 14, weight: 'bold' },
            bodyFont: { family: 'Outfit', size: 13 },
            padding: 12,
            cornerRadius: 8
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: colors.textColor, font: { family: 'Outfit', size: 12 } }
          },
          y: {
            grid: { color: colors.gridColor },
            ticks: { color: colors.textColor, font: { family: 'Outfit', size: 12 }, callback: (v) => v + ' Tons' }
          }
        }
      }
    });
  }

  renderWorkerPerformanceChart() {
    const ctx = document.getElementById('workerPerformanceChart');
    if (!ctx) return;

    const colors = this.getChartColors();
    const workers = db.getWorkers();
    const labels = workers.map(w => w.name);
    const efficiencies = workers.map(w => w.efficiency);
    const ratings = [96, 92, 98]; // Seeded performance values

    this.instances.workerChart = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: ['Collection Speed', 'Route Adherence', 'Citizen Feedback', 'Punctuality', 'Safety Score'],
        datasets: [
          {
            label: workers[0].name,
            data: [90, 95, 88, 92, 94],
            borderColor: colors.primaryColor,
            backgroundColor: 'rgba(56, 189, 248, 0.15)',
            borderWidth: 2,
            pointRadius: 3
          },
          {
            label: workers[1].name,
            data: [85, 90, 92, 88, 89],
            borderColor: colors.successColor,
            backgroundColor: 'rgba(52, 211, 153, 0.15)',
            borderWidth: 2,
            pointRadius: 3
          },
          {
            label: workers[2].name,
            data: [95, 96, 95, 94, 98],
            borderColor: colors.warningColor,
            backgroundColor: 'rgba(251, 191, 36, 0.15)',
            borderWidth: 2,
            pointRadius: 3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: colors.textColor, font: { family: 'Outfit', size: 11 } }
          }
        },
        scales: {
          r: {
            angleLines: { color: colors.gridColor },
            grid: { color: colors.gridColor },
            pointLabels: { color: colors.textColor, font: { family: 'Outfit', size: 10, weight: '600' } },
            ticks: { display: false, maxTicksLimit: 5 }
          }
        }
      }
    });
  }

  // Force chart update on data modification
  updateCharts() {
    const colors = this.getChartColors();
    const stats = db.getStats();
    
    // 1. Update Ward Chart
    if (this.instances.wardChart) {
      const percentageData = Object.keys(stats.wardStats).map(w => stats.wardStats[w].percentage);
      this.instances.wardChart.data.datasets[0].data = percentageData;
      this.instances.wardChart.data.datasets[0].backgroundColor = [colors.primaryColor, colors.successColor, colors.warningColor];
      this.instances.wardChart.options.scales.x.ticks.color = colors.textColor;
      this.instances.wardChart.options.scales.y.ticks.color = colors.textColor;
      this.instances.wardChart.options.scales.y.grid.color = colors.gridColor;
      this.instances.wardChart.update();
    }

    // 2. Update Weekly Volume Chart
    if (this.instances.weeklyChart) {
      const ctx = document.getElementById('weeklyVolumeChart');
      if (ctx) {
        const canvasContext = ctx.getContext('2d');
        const gradient = canvasContext.createLinearGradient(0, 0, 0, 300);
        gradient.addColorStop(0, colors.primaryGradientStart);
        gradient.addColorStop(1, colors.primaryGradientEnd);
        
        this.instances.weeklyChart.data.datasets[0].borderColor = colors.primaryColor;
        this.instances.weeklyChart.data.datasets[0].backgroundColor = gradient;
        this.instances.weeklyChart.data.datasets[0].pointBackgroundColor = colors.primaryColor;
        this.instances.weeklyChart.options.scales.x.ticks.color = colors.textColor;
        this.instances.weeklyChart.options.scales.y.ticks.color = colors.textColor;
        this.instances.weeklyChart.options.scales.y.grid.color = colors.gridColor;
        this.instances.weeklyChart.update();
      }
    }

    // 3. Update Worker Radar Chart
    if (this.instances.workerChart) {
      this.instances.workerChart.data.datasets[0].borderColor = colors.primaryColor;
      this.instances.workerChart.data.datasets[0].backgroundColor = 'rgba(56, 189, 248, 0.15)';
      this.instances.workerChart.data.datasets[1].borderColor = colors.successColor;
      this.instances.workerChart.data.datasets[1].backgroundColor = 'rgba(52, 211, 153, 0.15)';
      this.instances.workerChart.data.datasets[2].borderColor = colors.warningColor;
      this.instances.workerChart.data.datasets[2].backgroundColor = 'rgba(251, 191, 36, 0.15)';
      this.instances.workerChart.options.scales.r.angleLines.color = colors.gridColor;
      this.instances.workerChart.options.scales.r.grid.color = colors.gridColor;
      this.instances.workerChart.options.scales.r.pointLabels.color = colors.textColor;
      this.instances.workerChart.options.plugins.legend.labels.color = colors.textColor;
      this.instances.workerChart.update();
    }
  }

  // Re-trigger layout setup during theme switches
  switchTheme(newTheme) {
    this.theme = newTheme;
    this.updateCharts();
  }
}

// Global window reference mapper
window.SmartWasteCharts = SmartWasteCharts;
