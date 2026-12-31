/* ==========================================================================
   Smart Waste Collection System - Interactive GIS Mapping & Simulation (maps.js)
   ========================================================================== */

class SmartWasteMap {
  constructor(elementId, options = {}) {
    this.elementId = elementId;
    this.map = null;
    this.markers = {};
    this.polylines = [];
    this.truckMarker = null;
    this.simInterval = null;
    this.simSpeed = options.simSpeed || 1500; // ms per collection point
    this.wardFilter = options.wardFilter || null;
    
    this.init();
  }

  init() {
    const container = document.getElementById(this.elementId);
    if (!container) return;

    // Remove existing Leaflet map if initialized on this container
    if (container._leaflet_id) {
      container.outerHTML = `<div id="${this.elementId}" class="map-pane"></div>`;
    }

    // Coordinates: Delhi Chanakyapuri (center)
    const centerLat = 28.592;
    const centerLng = 77.216;

    this.map = L.map(this.elementId, {
      center: [centerLat, centerLng],
      zoom: 14,
      zoomControl: true,
      attributionControl: false
    });

    // Premium high-contrast street map tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19
    }).addTo(this.map);

    this.render();
  }

  render() {
    // Clear old layers
    Object.values(this.markers).forEach(m => this.map.removeLayer(m));
    this.markers = {};
    
    this.polylines.forEach(p => this.map.removeLayer(p));
    this.polylines = [];

    if (this.truckMarker) {
      this.map.removeLayer(this.truckMarker);
      this.truckMarker = null;
    }

    const houses = db.getHouses();
    const complaints = db.getComplaints();
    const activeComplaints = complaints.filter(c => c.status !== 'Resolved');

    // Filter by ward if necessary
    const filteredHouses = this.wardFilter 
      ? houses.filter(h => h.ward === this.wardFilter)
      : houses;

    // Draw House Bin Markers
    filteredHouses.forEach(house => {
      // Find if this house has an active complaint
      const hasComplaint = activeComplaints.some(c => c.houseId === house.id);
      
      let markerColor = '#f59e0b'; // Pending: Yellow
      let markerClass = 'pending-marker';
      let iconHtml = '🗑️';

      if (house.status === 'Completed') {
        markerColor = '#10b981'; // Completed: Green
        markerClass = 'completed-marker pulsing-indicator-collected';
        iconHtml = '✅';
      } else if (hasComplaint || house.status === 'Missed') {
        markerColor = '#ef4444'; // Missed/Complaint: Red
        markerClass = 'complaint-marker';
        iconHtml = '🚨';
      }

      // Create beautiful custom circular markup divicon
      const customIcon = L.divIcon({
        className: 'custom-gis-marker',
        html: `
          <div style="
            background-color: ${markerColor};
            width: 32px;
            height: 32px;
            border-radius: 50%;
            border: 2px solid white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.25);
            transition: all 0.3s ease;
          " class="${markerClass}">
            ${iconHtml}
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const marker = L.marker([house.lat, house.lng], { icon: customIcon })
        .addTo(this.map)
        .bindPopup(`
          <div style="font-family: 'Outfit', sans-serif; padding: 4px;">
            <h6 style="margin: 0 0 6px 0; font-weight: 700;">${house.id}: ${house.name}</h6>
            <p style="margin: 0 0 4px 0; font-size: 0.85rem; color: #64748b;"><strong>Address:</strong> ${house.address}</p>
            <p style="margin: 0 0 4px 0; font-size: 0.85rem; color: #64748b;"><strong>Ward:</strong> ${house.ward}</p>
            <div style="margin-top: 8px;">
              <span class="badge-status ${house.status === 'Completed' ? 'success' : (house.status === 'Missed' ? 'danger' : 'warning')}">
                ${house.status}
              </span>
            </div>
            <p style="margin: 6px 0 0 0; font-size: 0.75rem; color: #94a3b8;">Collected: ${house.lastCollected || 'N/A'}</p>
          </div>
        `);

      this.markers[house.id] = marker;
    });

    // Draw route polylines
    this.drawRouteOverlay(filteredHouses);
  }

  drawRouteOverlay(houses) {
    if (houses.length < 2) return;

    // Order coordinates for logical route optimization path
    const coords = houses.map(h => [h.lat, h.lng]);

    // Dashed Route Polyline representing AI Optimized Path
    const polyline = L.polyline(coords, {
      color: '#0284c7',
      weight: 4,
      opacity: 0.75,
      dashArray: '10, 10',
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(this.map);

    this.polylines.push(polyline);

    // Zoom map fit bounds to fit route nicely
    try {
      this.map.fitBounds(polyline.getBounds(), { padding: [40, 40] });
    } catch(e) {}
  }

  // GPS Route Simulation
  startSimulation(workerId, onStepCallback) {
    this.stopSimulation();

    const worker = db.getWorker(workerId);
    if (!worker) return;

    const assignedHouseIds = worker.housesAssigned;
    const allHouses = db.getHouses();
    
    // Sort houses in route order
    const routeHouses = assignedHouseIds
      .map(id => allHouses.find(h => h.id === id))
      .filter(Boolean);

    if (routeHouses.length === 0) return;

    let currentIndex = 0;

    // Create moving garbage truck icon
    const truckIcon = L.divIcon({
      className: 'truck-sim-marker',
      html: `
        <div style="
          background: linear-gradient(135deg, #10b981 0%, #0284c7 100%);
          width: 44px;
          height: 44px;
          border-radius: 50%;
          border: 3px solid white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          box-shadow: 0 4px 15px rgba(2, 132, 199, 0.4);
          animation: pulse-green 1.5s infinite;
        ">
          🚚
        </div>
      `,
      iconSize: [44, 44],
      iconAnchor: [22, 22]
    });

    // Start truck at the first house
    const startHouse = routeHouses[0];
    this.truckMarker = L.marker([startHouse.lat, startHouse.lng], { icon: truckIcon }).addTo(this.map);
    this.map.panTo([startHouse.lat, startHouse.lng]);

    // Timer logic to traverse route nodes
    this.simInterval = setInterval(() => {
      if (currentIndex >= routeHouses.length) {
        this.stopSimulation();
        db.addNotification('Route Finished', `Worker ${worker.name} has finished route for ${worker.ward}!`, 'success');
        if (onStepCallback) onStepCallback(true);
        return;
      }

      const activeHouse = routeHouses[currentIndex];
      
      // Animate truck marker movement
      this.truckMarker.setLatLng([activeHouse.lat, activeHouse.lng]);
      this.map.panTo([activeHouse.lat, activeHouse.lng]);

      // Perform collection action (updates database state & logs!)
      db.markHouseCollected(activeHouse.id, workerId);

      // Re-render markers to show newly colored green bin
      this.render();

      // Trigger standard step alerts
      if (onStepCallback) {
        onStepCallback(false, activeHouse, Math.round(((currentIndex + 1) / routeHouses.length) * 100));
      }

      currentIndex++;
    }, this.simSpeed);
  }

  stopSimulation() {
    if (this.simInterval) {
      clearInterval(this.simInterval);
      this.simInterval = null;
    }
  }
}

// Global window reference mapper
window.SmartWasteMap = SmartWasteMap;
window.activeMaps = {};
