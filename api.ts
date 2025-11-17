import { Farmer, Plantation, SoilTest, CropActivity, Product, Sale, Expenditure } from './types';

// =================================================================
// Backend Configuration
// =================================================================
const BACKEND_URL = (import.meta as any).env?.VITE_BACKEND_URL || 'http://localhost:5000';

// =================================================================
// Generic Local Storage API Functions (for fallback/mocking)
// =================================================================

const getItems = <T,>(key: string): T[] => {
    try {
        const items = localStorage.getItem(key);
        return items ? JSON.parse(items) : [];
    } catch (e) {
        console.error(`Error reading ${key} from localStorage`, e);
        return [];
    }
};

const saveItems = <T,>(key: string, items: T[]) => {
    try {
        localStorage.setItem(key, JSON.stringify(items));
    } catch (e) {
        console.error(`Error saving ${key} to localStorage`, e);
    }
};

// =================================================================
// Farmer API
// =================================================================

// --- LIVE API CALL ---
// This function now fetches data from your Node.js backend.
export const getFarmers = async (): Promise<Farmer[]> => {
    try {
        const response = await fetch(`${BACKEND_URL}/api/farmers.php`);
        
        // First, get the raw text from the response
        const responseText = await response.text();

        if (!response.ok) {
            // If we get an HTTP error (like 404 or 500), throw an error with the server's message.
            throw new Error(`Network response was not ok: ${response.status} ${response.statusText}. Server says: ${responseText}`);
        }
        
        // If the response is empty, return an empty array to avoid parsing errors.
        if (!responseText) {
            return [];
        }

        // Now, safely try to parse the text as JSON.
        try {
            const farmers: Farmer[] = JSON.parse(responseText);
            return farmers;
        } catch (e) {
            // If parsing fails, it's because the response is not valid JSON (likely a PHP error).
            console.error("Failed to parse JSON from server. This is likely a PHP error. Server response:", responseText);
            throw new Error('Server returned invalid data. Check the browser console for the exact server response.');
        }
    } catch (error) {
        console.error("Failed to fetch farmers:", error);
        // Fallback to localStorage or return empty array on error
        console.warn("Falling back to local storage for farmers due to an API error.");
        return getItems<Farmer>('farmers'); 
    }
};

// --- LIVE API CALL ---
// Send farmer data to your Node.js backend (create or update)
export const saveFarmer = async (farmerToSave: Farmer): Promise<Farmer> => {
    try {
        console.log('saveFarmer: Sending farmer data to backend:', farmerToSave);
        const response = await fetch(`${BACKEND_URL}/api/farmers.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(farmerToSave)
        });
        
        console.log('saveFarmer: Response status:', response.status, 'ok:', response.ok);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error(`Failed to save farmer: ${response.status} ${response.statusText}. Server says: ${errorText}`);
            throw new Error(`Failed to save farmer: ${response.status} ${response.statusText}`);
        }
        
        const responseText = await response.text();
        console.log('saveFarmer: Raw response text:', responseText);
        
        if (!responseText) {
            console.warn('saveFarmer: Empty response from backend, returning the farmer as-is');
            return farmerToSave;
        }
        
        const savedFarmer = JSON.parse(responseText);
        console.log('saveFarmer: Parsed and returning farmer:', savedFarmer);
        return savedFarmer;
    } catch (error) {
        console.error("saveFarmer: Caught error:", error);
        throw error; // Re-throw so the component can catch and handle it
    }
};

// --- LIVE API CALL ---
// Delete farmer from backend (send action flag)
export const deleteFarmer = async (serialNumber: string): Promise<void> => {
    try {
        const response = await fetch(`${BACKEND_URL}/api/farmers.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'delete', _id: serialNumber })
        });
        
        if (!response.ok) {
            throw new Error(`Failed to delete farmer: ${response.status} ${response.statusText}`);
        }
    } catch (error) {
        console.error("Failed to delete farmer:", error);
        // Fallback: delete from localStorage
        let farmers = getItems<Farmer>('farmers');
        farmers = farmers.filter(f => f.serialNumber !== serialNumber);
        saveItems('farmers', farmers);
    }
};


// =================================================================
// Plantation API
// =================================================================
export const getPlantations = async (): Promise<Plantation[]> => {
    try {
        const response = await fetch(`${BACKEND_URL}/api/plantations.php`);
        const responseText = await response.text();
        
        if (!response.ok) {
            throw new Error(`Failed to fetch plantations: ${response.status} ${response.statusText}`);
        }
        
        if (!responseText) return [];

        // Normalize returned plantations to ensure `id` exists (use `_id` when present)
        const raw: any[] = JSON.parse(responseText);
        const normalized = raw.map(p => ({ ...p, id: p.id || p._id || (`P${Date.now()}${Math.random()}`) }));
        return normalized as Plantation[];
    } catch (error) {
        console.error("Failed to fetch plantations:", error);
        return getItems<Plantation>('plantations');
    }
};

export const savePlantation = async (plantation: Plantation): Promise<Plantation> => {
    try {
        const response = await fetch(`${BACKEND_URL}/api/plantations.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(plantation)
        });
        
        const responseText = await response.text();
        if (!response.ok) {
            throw new Error(`Failed to save plantation: ${response.status} ${response.statusText}`);
        }
        const saved = responseText ? JSON.parse(responseText) : plantation;
        // Normalize id
        const normalized = { ...saved, id: saved.id || saved._id || plantation.id };
        return normalized as Plantation;
    } catch (error) {
        console.error("Failed to save plantation:", error);
        const plantations = getItems<Plantation>('plantations');
        plantations.push(plantation);
        saveItems('plantations', plantations);
        return plantation;
    }
};


// =================================================================
// Soil Test API (using localStorage - convert as needed)
// =================================================================
export const getSoilTests = (): Promise<SoilTest[]> => Promise.resolve(getItems<SoilTest>('soilTests'));
export const saveSoilTest = (testToSave: SoilTest): Promise<SoilTest> => {
    const tests = getItems<SoilTest>('soilTests');
    const existingIndex = tests.findIndex(t => t.id === testToSave.id);
    if (existingIndex > -1) {
        tests[existingIndex] = testToSave;
    } else {
        tests.push(testToSave);
    }
    saveItems('soilTests', tests);
    return Promise.resolve(testToSave);
};
export const deleteSoilTest = (id: string): Promise<void> => {
    let tests = getItems<SoilTest>('soilTests');
    tests = tests.filter(t => t.id !== id);
    saveItems('soilTests', tests);
    return Promise.resolve();
};


// =================================================================
// Crop Activity API (using localStorage - convert as needed)
// =================================================================
export const getCropActivities = (): Promise<CropActivity[]> => Promise.resolve(getItems<CropActivity>('cropActivities'));
export const saveCropActivities = (activitiesToSave: CropActivity[]): Promise<CropActivity[]> => {
    if (!activitiesToSave.length) return Promise.resolve([]);
    const plantationId = activitiesToSave[0].plantationId;
    let allActivities = getItems<CropActivity>('cropActivities');
    const otherActivities = allActivities.filter(a => a.plantationId !== plantationId);
    const updatedActivities = [...otherActivities, ...activitiesToSave];
    saveItems('cropActivities', updatedActivities);
    return Promise.resolve(activitiesToSave);
};
export const updateCropActivityPhoto = (activityId: string, photoType: 'livePhoto' | 'uploadedPhoto', data: string): Promise<CropActivity> => {
    const activities = getItems<CropActivity>('cropActivities');
    const activityIndex = activities.findIndex(a => a.id === activityId);
    if (activityIndex > -1) {
        activities[activityIndex] = { ...activities[activityIndex], [photoType]: data };
        saveItems('cropActivities', activities);
        return Promise.resolve(activities[activityIndex]);
    }
    return Promise.reject(new Error('Activity not found'));
};


// =================================================================
// Product API (using localStorage - convert as needed)
// =================================================================
export const getProducts = (): Promise<Product[]> => Promise.resolve(getItems<Product>('products'));
export const saveProduct = (product: Product): Promise<Product> => {
    const products = getItems<Product>('products');
    products.push(product);
    saveItems('products', products);
    return Promise.resolve(product);
};
export const deleteProduct = (id: string): Promise<void> => {
    let products = getItems<Product>('products');
    products = products.filter(p => p.id !== id);
    saveItems('products', products);
    return Promise.resolve();
};

// =================================================================
// Sale API (using localStorage - convert as needed)
// =================================================================
export const getSales = async (): Promise<Sale[]> => {
    const sales = getItems<Sale>('sales');
    console.log('getSales: Retrieved sales from localStorage:', sales);
    return Promise.resolve(sales);
};

export const saveSale = async (sale: Sale): Promise<Sale> => {
    try {
        console.log('saveSale: Saving sale to localStorage:', sale);
        const sales = getItems<Sale>('sales');
        sales.push(sale);
        saveItems('sales', sales);
        console.log('saveSale: Sale saved successfully. Total sales:', sales.length);
        return Promise.resolve(sale);
    } catch (error) {
        console.error('saveSale: Error saving sale:', error);
        throw error;
    }
};


// =================================================================
// Expenditure API (using localStorage - convert as needed)
// =================================================================
export const getExpenditures = (): Promise<Expenditure[]> => Promise.resolve(getItems<Expenditure>('expenditures'));
export const saveExpenditure = (expenditure: Expenditure): Promise<Expenditure> => {
    const expenditures = getItems<Expenditure>('expenditures');
    expenditures.push(expenditure);
    saveItems('expenditures', expenditures);
    return Promise.resolve(expenditure);
};