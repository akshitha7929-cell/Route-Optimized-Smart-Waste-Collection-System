/* ==========================================================================
   Smart Waste Collection System - Database & State Engine (db.js)
   ========================================================================== */

const STORAGE_KEY = 'SMART_WASTE_DB_STATE';

// Base coordinates: Central Smart City District (Delhi Chanakyapuri Area)
const MAP_CENTER = { lat: 28.595, lng: 77.215 };

// Seed Houses
const DEFAULT_HOUSES = [
  // Ward 1 (Chanakyapuri East)
  { id: 'H-101', name: 'Aarav Sharma', address: '12 Kautilya Marg', ward: 'Ward 1', lat: 28.598, lng: 77.210, status: 'Completed', lastCollected: '2026-05-30 08:30 AM', confirmed: true },
  { id: 'H-102', name: 'Rohan Gupta', address: '18 Kautilya Marg', ward: 'Ward 1', lat: 28.599, lng: 77.212, status: 'Pending', lastCollected: '2026-05-29 09:15 AM', confirmed: false },
  { id: 'H-103', name: 'Priya Patel', address: '24 Panchsheel Marg', ward: 'Ward 1', lat: 28.601, lng: 77.213, status: 'Pending', lastCollected: '2026-05-29 08:45 AM', confirmed: false },
  { id: 'H-104', name: 'Aditya Rao', address: '5 Shantipath', ward: 'Ward 1', lat: 28.596, lng: 77.208, status: 'Completed', lastCollected: '2026-05-30 07:50 AM', confirmed: true },
  { id: 'H-105', name: 'Neha Singh', address: '9 Shantipath', ward: 'Ward 1', lat: 28.594, lng: 77.209, status: 'Pending', lastCollected: '2026-05-29 08:10 AM', confirmed: false },
  { id: 'H-106', name: 'Vikram Malhotra', address: '14 Niti Marg', ward: 'Ward 1', lat: 28.593, lng: 77.211, status: 'Pending', lastCollected: '2026-05-29 09:40 AM', confirmed: false },
  { id: 'H-107', name: 'Ananya Sen', address: '22 Niti Marg', ward: 'Ward 1', lat: 28.595, lng: 77.213, status: 'Completed', lastCollected: '2026-05-30 08:15 AM', confirmed: true },
  
  // Ward 2 (Lodi Colony West)
  { id: 'H-201', name: 'Kabir Verma', address: 'Block 3, Lodi Estate', ward: 'Ward 2', lat: 28.590, lng: 77.218, status: 'Pending', lastCollected: '2026-05-29 09:00 AM', confirmed: false },
  { id: 'H-202', name: 'Mira Nair', address: 'Block 9, Lodi Estate', ward: 'Ward 2', lat: 28.592, lng: 77.220, status: 'Completed', lastCollected: '2026-05-30 09:10 AM', confirmed: true },
  { id: 'H-203', name: 'Sanjay Dutt', address: 'Block 15, Lodi Colony', ward: 'Ward 2', lat: 28.588, lng: 77.222, status: 'Pending', lastCollected: '2026-05-29 08:35 AM', confirmed: false },
  { id: 'H-204', name: 'Diya Kapoor', address: 'Block 21, Lodi Colony', ward: 'Ward 2', lat: 28.586, lng: 77.224, status: 'Completed', lastCollected: '2026-05-30 08:40 AM', confirmed: true },
  { id: 'H-205', name: 'Rajesh Kumar', address: '42 Amrita Shergill Marg', ward: 'Ward 2', lat: 28.591, lng: 77.225, status: 'Pending', lastCollected: '2026-05-29 09:05 AM', confirmed: false },
  { id: 'H-206', name: 'Shreya Ghoshal', address: '12 Prithviraj Road', ward: 'Ward 2', lat: 28.595, lng: 77.223, status: 'Pending', lastCollected: '2026-05-29 10:00 AM', confirmed: false },
  
  // Ward 3 (Sarojini Park North)
  { id: 'H-301', name: 'Arjun Das', address: 'A-22 Netaji Nagar', ward: 'Ward 3', lat: 28.582, lng: 77.208, status: 'Pending', lastCollected: '2026-05-29 10:20 AM', confirmed: false },
  { id: 'H-302', name: 'Kiran Bedi', address: 'B-45 Netaji Nagar', ward: 'Ward 3', lat: 28.584, lng: 77.210, status: 'Completed', lastCollected: '2026-05-30 09:25 AM', confirmed: true },
  { id: 'H-303', name: 'Varun Dhawan', address: 'C-12 Safdarjung Enclave', ward: 'Ward 3', lat: 28.580, lng: 77.212, status: 'Pending', lastCollected: '2026-05-29 08:50 AM', confirmed: false },
  { id: 'H-304', name: 'Riya Sen', address: 'C-88 Safdarjung Enclave', ward: 'Ward 3', lat: 28.578, lng: 77.214, status: 'Pending', lastCollected: '2026-05-29 09:30 AM', confirmed: false },
  { id: 'H-305', name: 'Amitabh Bachchan', address: '10 Safdarjung Road', ward: 'Ward 3', lat: 28.585, lng: 77.215, status: 'Completed', lastCollected: '2026-05-30 10:05 AM', confirmed: true },
];

// Seed Workers
const DEFAULT_WORKERS = [
  { id: 'W-101', name: 'Rajesh Shinde', ward: 'Ward 1', status: 'Active', housesAssigned: ['H-101', 'H-102', 'H-103', 'H-104', 'H-105', 'H-106', 'H-107'], efficiency: 94, avatar: '👷‍♂️' },
  { id: 'W-102', name: 'Sunil Paswan', ward: 'Ward 2', status: 'Active', housesAssigned: ['H-201', 'H-202', 'H-203', 'H-204', 'H-205', 'H-206'], efficiency: 89, avatar: '👷‍♀️' },
  { id: 'W-103', name: 'Ramesh Kumar', ward: 'Ward 3', status: 'Active', housesAssigned: ['H-301', 'H-302', 'H-303', 'H-304', 'H-305'], efficiency: 96, avatar: '👷' }
];

// Seed Complaints
const DEFAULT_COMPLAINTS = [
  { id: 'C-901', houseId: 'H-102', type: 'Missed Pick-up', detail: 'Garbage collector bypassed our bin at 9:15 AM today.', timestamp: '2026-05-30 10:15 AM', status: 'Pending', ward: 'Ward 1' },
  { id: 'C-902', houseId: 'H-205', type: 'Overflowing Bin', detail: 'The municipal bin near Shergill Marg is spilling over.', timestamp: '2026-05-30 11:00 AM', status: 'In Progress', ward: 'Ward 2' },
  { id: 'C-903', houseId: 'H-304', type: 'Improper Sorting', detail: 'Mixed waste dumped in organic bins, requires segregation assistance.', timestamp: '2026-05-29 02:40 PM', status: 'Resolved', ward: 'Ward 3', resolvedTime: '2026-05-29 05:30 PM' }
];

// Seed Historical Weekly Collection Weight (Tons)
const DEFAULT_HISTORY = {
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  weights: [12.4, 14.2, 13.8, 15.1, 14.7, 16.5, 10.2]
};

class SmartWasteDB {
  constructor() {
    this.state = null;
    this.init();
  }

  init() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        this.state = JSON.parse(raw);
      } catch (e) {
        console.error("Corrupted local state. Seeding clean database.", e);
        this.seed();
      }
    } else {
      this.seed();
    }
  }

  seed() {
    this.state = {
      houses: [...DEFAULT_HOUSES],
      workers: [...DEFAULT_WORKERS],
      complaints: [...DEFAULT_COMPLAINTS],
      weeklyHistory: { ...DEFAULT_HISTORY },
      notifications: [
        { title: 'Shift Started', text: 'System initialized. Workers reporting on duty.', time: '07:00 AM', type: 'primary' },
        { title: 'Complaint Logged', text: 'House H-102 filed a Missed Pick-up report.', time: '10:15 AM', type: 'danger' }
      ]
    };
    this.save();
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }

  getHouses() {
    return this.state.houses;
  }

  getHouse(id) {
    return this.state.houses.find(h => h.id.toUpperCase() === id.toUpperCase());
  }

  getWorkers() {
    return this.state.workers;
  }

  getWorker(id) {
    return this.state.workers.find(w => w.id === id);
  }

  getComplaints() {
    return this.state.complaints;
  }

  getWeeklyHistory() {
    return this.state.weeklyHistory;
  }

  getNotifications() {
    return this.state.notifications;
  }

  // --- Transactions ---

  markHouseCollected(houseId, workerId) {
    const house = this.state.houses.find(h => h.id === houseId);
    if (!house) return false;

    // Set house status
    house.status = 'Completed';
    const now = new Date();
    const timeStr = now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    house.lastCollected = timeStr;
    house.confirmed = true;

    // Check if worker completed route
    const worker = this.getWorker(workerId);
    let workerName = worker ? worker.name : 'System';

    // Auto resolve any pending/in-progress complaints for this house
    this.state.complaints.forEach(c => {
      if (c.houseId === houseId && c.status !== 'Resolved') {
        c.status = 'Resolved';
        c.resolvedTime = timeStr;
        
        // Notify
        this.addNotification(
          'Complaint Resolved',
          `Ticket for ${houseId} resolved by route completion by ${workerName}.`,
          'success'
        );
      }
    });

    this.addNotification(
      'Waste Collected',
      `House ${houseId} (${house.name}) marked collected by ${workerName}.`,
      'success'
    );

    this.save();
    return true;
  }

  fileComplaint(houseId, type, detail) {
    const house = this.getHouse(houseId);
    if (!house) return false;

    const nextId = 'C-' + (900 + this.state.complaints.length + 1);
    const now = new Date();
    const timeStr = now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newComplaint = {
      id: nextId,
      houseId: house.id,
      type: type,
      detail: detail,
      timestamp: timeStr,
      status: 'Pending',
      ward: house.ward
    };

    // Update house state to show warning
    house.status = 'Missed';
    house.confirmed = false;

    this.state.complaints.unshift(newComplaint);

    this.addNotification(
      'Complaint Logged',
      `Ticket ${nextId} created for ${house.id} (${type}).`,
      'danger'
    );

    this.save();
    return newComplaint;
  }

  updateComplaintStatus(complaintId, status) {
    const comp = this.state.complaints.find(c => c.id === complaintId);
    if (!comp) return false;

    comp.status = status;
    if (status === 'Resolved') {
      const now = new Date();
      comp.resolvedTime = now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      
      // Auto-set house back to completed
      const house = this.getHouse(comp.houseId);
      if (house) {
        house.status = 'Completed';
        house.lastCollected = comp.resolvedTime;
        house.confirmed = true;
      }
    }

    this.addNotification(
      'Ticket Updated',
      `Ticket ${complaintId} status changed to ${status}.`,
      'warning'
    );

    this.save();
    return true;
  }

  addNotification(title, text, type = 'primary') {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    this.state.notifications.unshift({
      title,
      text,
      time: timeStr,
      type
    });
    
    // Keep max 20 notifications
    if (this.state.notifications.length > 20) {
      this.state.notifications.pop();
    }
    
    this.save();
    
    // Trigger custom event so the UI updates globally
    const event = new CustomEvent('waste_db_notification', { detail: { title, text, type } });
    window.dispatchEvent(event);
  }

  // --- Statistics Helpers ---

  getStats() {
    const houses = this.state.houses;
    const workers = this.state.workers;
    const complaints = this.state.complaints;

    const totalHouses = houses.length;
    const completed = houses.filter(h => h.status === 'Completed').length;
    const missed = houses.filter(h => h.status === 'Missed').length;
    const pending = totalHouses - completed - missed;

    const completionRate = totalHouses > 0 ? Math.round((completed / totalHouses) * 100) : 0;
    const activeWorkers = workers.filter(w => w.status === 'Active').length;
    
    // Ward Wise Stats
    const wards = ['Ward 1', 'Ward 2', 'Ward 3'];
    const wardStats = {};

    wards.forEach(w => {
      const wHouses = houses.filter(h => h.ward === w);
      const wCompleted = wHouses.filter(h => h.status === 'Completed').length;
      wardStats[w] = {
        total: wHouses.length,
        completed: wCompleted,
        missed: wHouses.filter(h => h.status === 'Missed').length,
        percentage: wHouses.length > 0 ? Math.round((wCompleted / wHouses.length) * 100) : 0
      };
    });

    return {
      totalHouses,
      completed,
      missed,
      pending,
      completionRate,
      activeWorkers,
      openComplaints: complaints.filter(c => c.status !== 'Resolved').length,
      resolvedComplaints: complaints.filter(c => c.status === 'Resolved').length,
      wardStats
    };
  }
}

// Global instance
const db = new SmartWasteDB();
window.SmartWasteDBInstance = db;
