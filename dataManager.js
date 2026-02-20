/**
 * DataManager - Unified data layer with automatic backend fallback to localStorage
 * Handles all CRUD operations with automatic sync when backend becomes available
 */

const API_BASE = 'http://localhost:5000/api';

// Sync queue to store pending operations when offline
let syncQueue = [];
let isOnline = true;
let dataCache = {
    subjects: [],
    questions: [],
    codes: [],
    students: [],
    results: []
};

// Initialize - try to fetch from backend, fallback to localStorage
async function initializeData() {
    console.log('Initializing data...');
    await checkBackendConnection();
    await loadAllData();
    startSyncInterval();
    setupOnlineListener();
}

// Check if backend is available
async function checkBackendConnection() {
    try {
        const response = await fetch(`${API_BASE}/health`, { 
            method: 'GET',
            timeout: 5000 
        });
        if (response.ok) {
            const data = await response.json();
            isOnline = data.status === 'connected';
            console.log('Backend status:', isOnline ? 'Online' : 'Offline');
            return isOnline;
        }
    } catch (err) {
        console.log('Backend unavailable:', err.message);
        isOnline = false;
    }
    return false;
}

// Load all data from backend or localStorage
async function loadAllData() {
    // Load subjects
    dataCache.subjects = await fetchData('subjects', 'subjects');
    
    // Load questions
    dataCache.questions = await fetchData('questions', 'questions');
    
    // Load codes
    dataCache.codes = await fetchData('codes', 'codes');
    
    // Load students
    dataCache.students = await fetchData('students', 'students');
    
    // Load results
    dataCache.results = JSON.parse(localStorage.getItem('results')) || [];
    
    console.log('Data loaded:', dataCache);
    return dataCache;
}

// Generic fetch function with fallback
async function fetchData(endpoint, storageKey) {
    if (isOnline) {
        try {
            const response = await fetch(`${API_BASE}/${endpoint}`);
            if (response.ok) {
                const data = await response.json();
                // Cache to localStorage
                localStorage.setItem(storageKey, JSON.stringify(data));
                console.log(`Loaded ${endpoint} from backend:`, data.length, 'items');
                return data;
            }
        } catch (err) {
            console.log(`Failed to fetch ${endpoint} from backend:`, err.message);
        }
    }
    
    // Fallback to localStorage
    const localData = JSON.parse(localStorage.getItem(storageKey)) || [];
    console.log(`Loaded ${endpoint} from localStorage:`, localData.length, 'items');
    return localData;
}

// Save data - try backend first, then localStorage
async function saveData(endpoint, data, storageKey, idField = '_id') {
    // Try backend first
    if (isOnline) {
        try {
            const response = await fetch(`${API_BASE}/${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log(`Saved ${endpoint} to backend:`, result);
                
                // Update cache
                data[idField] = result[idField] || result.id || Date.now().toString();
                dataCache[storageKey].push(data);
                localStorage.setItem(storageKey, JSON.stringify(dataCache[storageKey]));
                
                return { success: true, data: result, source: 'backend' };
            }
        } catch (err) {
            console.log(`Failed to save ${endpoint} to backend:`, err.message);
            // Add to sync queue
            syncQueue.push({ endpoint, data, storageKey, action: 'create' });
        }
    }
    
    // Fallback to localStorage
    data[idField] = data[idField] || Date.now().toString() + Math.random().toString().slice(2);
    dataCache[storageKey].push(data);
    localStorage.setItem(storageKey, JSON.stringify(dataCache[storageKey]));
    console.log(`Saved ${endpoint} to localStorage:`, data);
    
    return { success: true, data, source: 'localStorage' };
}

// Update data
async function updateData(endpoint, id, data, storageKey, idField = '_id') {
    if (isOnline) {
        try {
            const response = await fetch(`${API_BASE}/${endpoint}/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log(`Updated ${endpoint} in backend:`, result);
                
                // Update cache
                const index = dataCache[storageKey].findIndex(item => item[idField] === id);
                if (index !== -1) {
                    dataCache[storageKey][index] = { ...dataCache[storageKey][index], ...result };
                    localStorage.setItem(storageKey, JSON.stringify(dataCache[storageKey]));
                }
                
                return { success: true, data: result, source: 'backend' };
            }
        } catch (err) {
            console.log(`Failed to update ${endpoint} in backend:`, err.message);
            syncQueue.push({ endpoint, id, data, storageKey, action: 'update' });
        }
    }
    
    // Fallback to localStorage
    const index = dataCache[storageKey].findIndex(item => item[idField] === id);
    if (index !== -1) {
        dataCache[storageKey][index] = { ...dataCache[storageKey][index], ...data };
        localStorage.setItem(storageKey, JSON.stringify(dataCache[storageKey]));
        console.log(`Updated ${endpoint} in localStorage:`, data);
    }
    
    return { success: true, data, source: 'localStorage' };
}

// Delete data
async function deleteData(endpoint, id, storageKey, idField = '_id') {
    if (isOnline) {
        try {
            const response = await fetch(`${API_BASE}/${endpoint}/${id}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                console.log(`Deleted ${endpoint} from backend:`, id);
                
                // Update cache
                dataCache[storageKey] = dataCache[storageKey].filter(item => item[idField] !== id);
                localStorage.setItem(storageKey, JSON.stringify(dataCache[storageKey]));
                
                return { success: true, source: 'backend' };
            }
        } catch (err) {
            console.log(`Failed to delete ${endpoint} from backend:`, err.message);
            syncQueue.push({ endpoint, id, storageKey, action: 'delete' });
        }
    }
    
    // Fallback to localStorage
    dataCache[storageKey] = dataCache[storageKey].filter(item => item[idField] !== id);
    localStorage.setItem(storageKey, JSON.stringify(dataCache[storageKey]));
    console.log(`Deleted ${endpoint} from localStorage:`, id);
    
    return { success: true, source: 'localStorage' };
}

// Validate code
async function validateCode(code) {
    if (isOnline) {
        try {
            const response = await fetch(`${API_BASE}/codes/validate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code })
            });
            
            if (response.ok) {
                const result = await response.json();
                if (result.valid) {
                    // Update code usage in localStorage
                    const localCodes = JSON.parse(localStorage.getItem('codes')) || [];
                    const codeIndex = localCodes.findIndex(c => c.code === code);
                    if (codeIndex !== -1) {
                        localCodes[codeIndex].used = (localCodes[codeIndex].used || 0) + 1;
                        localStorage.setItem('codes', JSON.stringify(localCodes));
                    }
                    return { success: true, data: result, source: 'backend' };
                }
                return { success: false, message: result.message };
            }
        } catch (err) {
            console.log('Backend validation failed, trying localStorage');
        }
    }
    
    // Fallback to localStorage
    const localCodes = JSON.parse(localStorage.getItem('codes')) || [];
    const codeDoc = localCodes.find(c => c.code === code);
    
    if (!codeDoc) {
        return { success: false, message: 'Code not found' };
    }
    
    if (codeDoc.used >= codeDoc.maxStudents) {
        return { success: false, message: 'Code already used' };
    }
    
    // Mark as used locally
    codeDoc.used = (codeDoc.used || 0) + 1;
    localStorage.setItem('codes', JSON.stringify(localCodes));
    
    return {
        success: true,
        data: {
            valid: true,
            subjects: codeDoc.subjects,
            duration: codeDoc.duration,
            codeId: codeDoc._id
        },
        source: 'localStorage'
    };
}

// Sync pending operations when backend becomes available
async function syncPendingOperations() {
    if (!isOnline || syncQueue.length === 0) return;
    
    console.log(`Syncing ${syncQueue.length} pending operations...`);
    const queue = [...syncQueue];
    syncQueue = [];
    
    for (const op of queue) {
        try {
            switch (op.action) {
                case 'create':
                    await fetch(`${API_BASE}/${op.endpoint}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(op.data)
                    });
                    break;
                case 'update':
                    await fetch(`${API_BASE}/${op.endpoint}/${op.id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(op.data)
                    });
                    break;
                case 'delete':
                    await fetch(`${API_BASE}/${op.endpoint}/${op.id}`, {
                        method: 'DELETE'
                    });
                    break;
            }
            console.log(`Synced ${op.action} ${op.endpoint}`);
        } catch (err) {
            console.log(`Failed to sync ${op.action} ${op.endpoint}:`, err.message);
            syncQueue.push(op);
        }
    }
    
    // Reload all data from backend after sync
    if (syncQueue.length === 0) {
        await loadAllData();
    }
}

// Start periodic sync check
function startSyncInterval() {
    setInterval(async () => {
        const wasOnline = isOnline;
        await checkBackendConnection();
        
        if (isOnline && !wasOnline) {
            console.log('Backend became available, syncing...');
            await syncPendingOperations();
        }
    }, 30000); // Check every 30 seconds
}

// Listen for online/offline events
function setupOnlineListener() {
    window.addEventListener('online', async () => {
        console.log('Network online detected');
        await checkBackendConnection();
        if (isOnline) {
            await syncPendingOperations();
        }
    });
    
    window.addEventListener('offline', () => {
        console.log('Network offline detected');
        isOnline = false;
    });
}

// Get current data
function getData(type) {
    return dataCache[type] || [];
}

// Get connection status
function getStatus() {
    return {
        isOnline,
        pendingSync: syncQueue.length,
        dataCount: {
            subjects: dataCache.subjects.length,
            questions: dataCache.questions.length,
            codes: dataCache.codes.length,
            students: dataCache.students.length,
            results: dataCache.results.length
        }
    };
}

// Export functions for use in other scripts
window.DataManager = {
    initialize: initializeData,
    checkConnection: checkBackendConnection,
    refresh: loadAllData,
    get: getData,
    save: saveData,
    update: updateData,
    delete: deleteData,
    validateCode: validateCode,
    getStatus: getStatus,
    syncNow: syncPendingOperations
};

console.log('DataManager loaded');
