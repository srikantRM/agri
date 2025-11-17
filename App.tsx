import React, { useState, useEffect, useRef, useCallback, ChangeEvent } from 'react';
import { User, Farmer, Plantation, SoilTest, CropActivity, Product, Sale, SaleItem, Expenditure } from './types';
import { MOCK_USERS, NAV_ITEMS, SCHEDULE_TEMPLATE } from './constants';
import * as api from './api';
import { EditIcon, DeleteIcon, PrintIcon, AddIcon, SaveIcon, CameraIcon, UploadIcon, LogoutIcon } from './components/Icons';

// =================================================================
// Toast Notification Component
// =================================================================
interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
  duration?: number;
  onClose?: () => void;
}

const Toast: React.FC<ToastProps> = ({ message, type, duration = 3000, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const bgColor = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    info: 'bg-blue-500'
  }[type];

  return (
    <div className={`fixed bottom-4 right-4 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-bounce`}>
      {message}
    </div>
  );
};

// =================================================================
// Reusable UI Components
// =================================================================

const Card: React.FC<{ children: React.ReactNode; className?: string, title: string }> = ({ children, className = '', title }) => (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
        <h2 className="text-2xl font-bold text-gray-800 mb-6 pb-2 border-b-2 border-green-600">{title}</h2>
        {children}
    </div>
);

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

const Input: React.FC<InputProps> = ({ label, id, ...props }) => (
    <div>
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <input id={id} {...props} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 sm:text-sm" />
    </div>
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label: string;
}
const Select: React.FC<SelectProps> = ({label, id, children, ...props}) => (
    <div>
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <select id={id} {...props} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 sm:text-sm bg-white">
            {children}
        </select>
    </div>
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: React.ReactNode;
  size?: 'sm' | 'md';
}

const Button: React.FC<ButtonProps> = ({ children, variant = 'primary', icon, className = '', size = 'md', ...props }) => {
  const baseClasses = 'inline-flex items-center justify-center border border-transparent font-medium rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 transition-transform transform hover:scale-105';
  const sizeClasses = {
      sm: 'px-2.5 py-1.5 text-xs',
      md: 'px-4 py-2 text-sm',
  }
  const variantClasses = {
    primary: 'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500',
    secondary: 'bg-gray-200 text-gray-700 hover:bg-gray-300 focus:ring-gray-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
  };
  return (
    <button className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`} {...props}>
      {icon && <span className="mr-2 -ml-1">{icon}</span>}
      {children}
    </button>
  );
};

const Modal: React.FC<{ isOpen: boolean; onClose: () => void; children: React.ReactNode; title: string }> = ({ isOpen, onClose, children, title }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center" aria-modal="true" role="dialog">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full m-4">
                <div className="flex justify-between items-center p-4 border-b">
                    <h3 className="text-lg font-semibold">{title}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">&times;</button>
                </div>
                <div className="p-6">
                    {children}
                </div>
            </div>
        </div>
    );
};


// =================================================================
// Farmer Search Component
// =================================================================

interface FarmerSearchProps {
    farmers: Farmer[];
    onSelectFarmer: (farmer: Farmer | null) => void;
    clearOnSelect?: boolean;
}
const FarmerSearch: React.FC<FarmerSearchProps> = ({ farmers, onSelectFarmer, clearOnSelect = false }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState<Farmer[]>([]);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const searchRef = useRef<HTMLDivElement>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearchTerm(value);
        onSelectFarmer(null); // Clear previous selection when typing

        if (value.trim()) {
            const filteredFarmers = farmers.filter(f =>
                f.name.toLowerCase().includes(value.toLowerCase()) ||
                f.phone.includes(value)
            );
            setResults(filteredFarmers);
            setIsDropdownOpen(true);
        } else {
            setResults([]);
            setIsDropdownOpen(false);
        }
    };

    const handleSelect = (farmer: Farmer) => {
        onSelectFarmer(farmer);
        setSearchTerm(clearOnSelect ? '' : farmer.name);
        setIsDropdownOpen(false);
    };
    
    // Close dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    return (
        <div className="relative mb-6" ref={searchRef}>
            <label htmlFor="farmer-search" className="block text-sm font-medium text-gray-700 mb-1">Search & Select Farmer (Name/Phone)</label>
            <input
                id="farmer-search"
                type="text"
                value={searchTerm}
                onChange={handleInputChange}
                onFocus={() => { if(searchTerm.trim()) setIsDropdownOpen(true); }}
                placeholder="Start typing to search..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 sm:text-sm"
                autoComplete="off"
            />
            {isDropdownOpen && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {results.length > 0 ? (
                        results.map(farmer => (
                            <div
                                key={farmer.serialNumber}
                                onClick={() => handleSelect(farmer)}
                                className="px-4 py-2 cursor-pointer hover:bg-green-100"
                            >
                                <p className="font-semibold">{farmer.name}</p>
                                <p className="text-sm text-gray-500">{farmer.phone} - {farmer.village}</p>
                            </div>
                        ))
                    ) : (
                        <div className="px-4 py-2 text-gray-500">
                           {searchTerm ? 'No farmers found.' : 'Type to search.'}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

// =================================================================
// File to Base64 Converter
// =================================================================

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = (reader.result as string); // Keep the data URL prefix
            resolve(result);
        };
        reader.onerror = error => reject(error);
    });
};

// =================================================================
// Form Components
// =================================================================

const emptyFarmer: Farmer = { serialNumber: '', name: '', aadhar: '', phone: '', totalLand: '', surveyNo: '', village: '', hobli: '', taluka: '', nslRaitCode: '' };

// --- Farmer Registration ---
const FarmerRegistrationForm: React.FC<{
    onSave: (farmer: Farmer) => void;
    farmerToEdit: Farmer | null;
    onCancelEdit: () => void;
}> = ({ onSave, farmerToEdit, onCancelEdit }) => {
    const [farmer, setFarmer] = useState<Farmer>(emptyFarmer);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        setFarmer(farmerToEdit || emptyFarmer);
    }, [farmerToEdit]);

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFarmer(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = async () => {
        if(!farmer.name || !farmer.phone || !farmer.aadhar) {
            alert('Please fill at least Name, Aadhar and Phone fields');
            return;
        }
        
        setIsSaving(true);
        const farmerToSave = { ...farmer };
        if (!farmerToSave.serialNumber) {
            farmerToSave.serialNumber = `F${Date.now()}`;
        }

        try {
            await onSave(farmerToSave);
            setFarmer(emptyFarmer); // Clear form only after save completes
        } catch (error) {
            console.error('Error in handleSave:', error);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Card title={farmerToEdit ? 'Edit Farmer' : 'Farmer Registration'}>
            <div className="space-y-6">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <h4 className="text-sm font-semibold text-blue-900 mb-3">Personal Information</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Input label="Farmer Serial Number" name="serialNumber" value={farmer.serialNumber} onChange={handleChange} placeholder="Auto-generated if empty" disabled={!!farmerToEdit}/>
                        <Input label="Farmer Name" name="name" value={farmer.name} onChange={handleChange} required />
                        <Input label="Aadhar Number" name="aadhar" value={farmer.aadhar} onChange={handleChange} required type="number"/>
                        <Input label="Phone Number" name="phone" value={farmer.phone} onChange={handleChange} required type="tel"/>
                        <Input label="NSL Rait Code" name="nslRaitCode" value={farmer.nslRaitCode} onChange={handleChange} />
                    </div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <h4 className="text-sm font-semibold text-green-900 mb-3">Land Details</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Input label="Total Land (in Acres)" name="totalLand" value={farmer.totalLand} onChange={handleChange} />
                        <Input label="Survey Number" name="surveyNo" value={farmer.surveyNo} onChange={handleChange} />
                    </div>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                    <h4 className="text-sm font-semibold text-purple-900 mb-3">Address Details</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Input label="Village" name="village" value={farmer.village} onChange={handleChange} />
                        <Input label="Hobli" name="hobli" value={farmer.hobli} onChange={handleChange} />
                        <Input label="Taluka" name="taluka" value={farmer.taluka} onChange={handleChange} />
                    </div>
                </div>
            </div>
            <div className="mt-8 flex justify-end space-x-3 no-print">
                {farmerToEdit && <Button variant="secondary" onClick={onCancelEdit} disabled={isSaving}>Cancel</Button>}
                <Button onClick={handleSave} icon={<SaveIcon/>} disabled={isSaving}>{isSaving ? 'Saving...' : (farmerToEdit ? 'Update Farmer' : 'Save Farmer')}</Button>
            </div>
        </Card>
    );
};


// --- Farmer List ---
const FarmerList: React.FC<{
    farmers: Farmer[];
    onEdit: (farmer: Farmer) => void;
    onDelete: (serialNumber: string) => void;
}> = ({ farmers, onEdit, onDelete }) => (
    <Card title="Registered Farmers" className="mt-8">
        <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Serial No</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">NSL Code</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Village</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {farmers.map(farmer => (
                        <tr key={farmer.serialNumber}>
                            <td className="px-4 py-4 whitespace-nowrap text-sm">{farmer.serialNumber}</td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{farmer.name}</td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm">{farmer.phone}</td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm">{farmer.nslRaitCode}</td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm">{farmer.village}</td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                <Button size="sm" variant="secondary" onClick={() => onEdit(farmer)} icon={<EditIcon/>}>Edit</Button>
                                <Button size="sm" variant="danger" onClick={() => onDelete(farmer.serialNumber)} icon={<DeleteIcon/>}>Delete</Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </Card>
);


// --- Plantation Application ---
const PlantationApplicationForm: React.FC<{
    farmers: Farmer[],
    onSave: (plantation: Plantation) => void;
}> = ({ farmers, onSave }) => {
    const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
    const [plantation, setPlantation] = useState<Partial<Plantation>>({});

    const handleSelectFarmer = (farmer: Farmer | null) => {
        setSelectedFarmer(farmer);
        setPlantation(p => ({ ...p, farmerSerialNumber: farmer?.serialNumber }));
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setPlantation(prev => ({ ...prev, [name]: value }));
    };
    
    const handleSave = () => {
        if (!selectedFarmer) {
            alert('Please select a farmer');
            return;
        }
        onSave({ id: `P${Date.now()}`, farmerSerialNumber: selectedFarmer.serialNumber, ...plantation } as Plantation);
        setSelectedFarmer(null);
        setPlantation({});
    };

    return (
        <Card title="Plantation Application">
            <FarmerSearch farmers={farmers} onSelectFarmer={handleSelectFarmer} clearOnSelect />
            {selectedFarmer && (
                <div className="space-y-6">
                    <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-300">
                        <h4 className="text-sm font-bold text-blue-900 mb-3">Selected Farmer Details</h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white p-3 rounded border border-blue-200"><span className="font-semibold text-sm">Name:</span> <span className="text-blue-700 font-bold">{selectedFarmer.name}</span></div>
                            <div className="bg-white p-3 rounded border border-blue-200"><span className="font-semibold text-sm">Phone:</span> <span className="text-blue-700 font-bold">{selectedFarmer.phone}</span></div>
                            <div className="bg-white p-3 rounded border border-blue-200"><span className="font-semibold text-sm">Total Land:</span> <span className="text-blue-700 font-bold">{selectedFarmer.totalLand} Acres</span></div>
                            <div className="bg-white p-3 rounded border border-blue-200"><span className="font-semibold text-sm">Village:</span> <span className="text-blue-700 font-bold">{selectedFarmer.village}</span></div>
                        </div>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <h4 className="text-sm font-semibold text-green-900 mb-4">Plantation Details</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <Input label="Plantation Land (Acres)" name="plantationLand" value={plantation.plantationLand || ''} onChange={handleChange} required />
                            <Input label="Plantation Date" name="plantationDate" type="date" value={plantation.plantationDate || ''} onChange={handleChange} required />
                            <Input label="Last Harvesting Date" name="lastHarvestingDate" type="date" value={plantation.lastHarvestingDate || ''} onChange={handleChange} />
                            <Input label="Variety" name="variety" value={plantation.variety || ''} onChange={handleChange} required />
                            <Input label="Crop Name" name="cropName" value={plantation.cropName || ''} onChange={handleChange} required />
                        </div>
                    </div>
                    <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                        <h4 className="text-sm font-semibold text-orange-900 mb-4">Spacing Details</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="Plant-to-Plant Distance (m)" name="plantDistance" value={plantation.plantDistance || ''} onChange={handleChange} required />
                            <Input label="Line-to-Line Distance (m)" name="lineDistance" value={plantation.lineDistance || ''} onChange={handleChange} required />
                        </div>
                    </div>
                    <div className="flex justify-end space-x-3 no-print">
                        <Button onClick={handleSave} icon={<SaveIcon />}>Save Application</Button>
                    </div>
                </div>
            )}
        </Card>
    );
};


// --- Soil Testing ---
const emptySoilTest: SoilTest = { id: '', farmerSerialNumber: '', sampleNumber: '', date: new Date().toISOString().split('T')[0], waterSource: '', soilTexture: '', limeTest: '', ph: '', organicCarbon: '', nitrateNitrogen: '', ammoniacalNitrogen: '', phosphorus: '', potassium: '', sulphur: '', zinc: '', iron: '', boron: '', remark: '', recommendation: '' };

const nutrientDefinitions = [
    { key: 'ph', label: '4. pH', options: [ {value: 'acidic', label: 'Acidic <6.0'}, {value: 'medium', label: 'Medium 6.0-7.5'}, {value: 'low-alk', label: 'Low alk. 7.6-8.5'}, {value: 'high-alk', label: 'High alk. >8.6'} ] },
    { key: 'organicCarbon', label: '5. Organic carbon', options: [ {value: 'low', label: 'Low <0.5'}, {value: 'medium', label: 'Medium 0.5-0.75'}, {value: 'high', label: 'High >0.75'} ] },
    { key: 'nitrateNitrogen', label: '6. Nitrate nitrogen- kg/acre', options: [ {value: 'low', label: 'Low 2-3'}, {value: 'medium', label: 'Medium 5-1'}, {value: 'high', label: 'High 15-20'} ] },
    { key: 'ammoniacalNitrogen', label: '7. Ammoniacal nitrogen- kg/acre', options: [ {value: 'low', label: 'Low 0-5'}, {value: 'medium', label: 'Medium 20-30'}, {value: 'high', label: 'High >50'} ] },
    { key: 'phosphorus', label: '8. Available P₂O₅- kg/acre', options: [ {value: 'low', label: 'Low <10'}, {value: 'medium', label: 'Medium 10-24'}, {value: 'high', label: 'High >24'} ] },
    { key: 'potassium', label: '9. Available K₂O- kg/acre', options: [ {value: 'low', label: 'Low <58'}, {value: 'medium', label: 'Medium 58-136'}, {value: 'high', label: 'High >136'} ] },
    { key: 'sulphur', label: '10. Available Sulphur (ppm)', options: [ {value: 'low', label: 'Low 0-10'}, {value: 'medium', label: 'Medium 10-15'}, {value: 'high', label: 'High >15'} ] },
    { key: 'zinc', label: '11. Available zinc (ppm)', options: [ {value: 'low', label: 'Low <0.65'}, {value: 'high', label: 'High >0.65'} ] },
    { key: 'iron', label: '12. Available iron (ppm)', options: [ {value: 'low', label: 'Low <5'}, {value: 'medium', label: 'Medium 5-20'}, {value: 'high', label: 'High >20'} ] },
    { key: 'boron', label: '13. Available boron (ppm)', options: [ {value: 'low', label: 'Low <0.5'}, {value: 'medium', label: 'Medium 0.5-2'}, {value: 'high', label: 'High >2'} ] },
];

const SoilTestingForm: React.FC<{
    farmers: Farmer[];
    onSave: (test: SoilTest) => void;
    testToEdit: SoilTest | null;
    onCancelEdit: () => void;
}> = ({ farmers, onSave, testToEdit, onCancelEdit }) => {
    const [test, setTest] = useState<SoilTest>(emptySoilTest);
    const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);

    useEffect(() => {
        if (testToEdit) {
            setTest(testToEdit);
            const farmer = farmers.find(f => f.serialNumber === testToEdit.farmerSerialNumber);
            setSelectedFarmer(farmer || null);
        } else {
            setTest(emptySoilTest);
            setSelectedFarmer(null);
        }
    }, [testToEdit, farmers]);
    
    const handleSelectFarmer = (farmer: Farmer | null) => {
        setSelectedFarmer(farmer);
        setTest(t => ({ ...emptySoilTest, date: new Date().toISOString().split('T')[0], farmerSerialNumber: farmer?.serialNumber || '' }));
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setTest(prev => ({ ...prev, [name]: value }));
    };
    
    const handleRadioChange = (name: keyof SoilTest, value: string) => {
        setTest(prev => ({...prev, [name]: value}));
    };

    const handleSave = () => {
        if (!selectedFarmer) {
            alert('Please select a farmer first.');
            return;
        }
        const testToSave = { ...test, farmerSerialNumber: selectedFarmer.serialNumber };
        if (!testToSave.id) {
            testToSave.id = `ST${Date.now()}`;
        }
        onSave(testToSave);
        setTest(emptySoilTest);
        setSelectedFarmer(null);
    };
    
    const SimpleRadioGroup: React.FC<{name: keyof SoilTest, label: string, options: {value: string, label: string}[], value: string}> = ({name, label, options, value}) => (
        <div className="border p-3 rounded-md h-full flex flex-col justify-center">
            <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
                {options.map(opt => (
                     <div key={opt.value} className="flex items-center">
                        <input id={`${name}-${opt.value}`} name={name} type="radio" className="focus:ring-green-500 h-4 w-4 text-green-600 border-gray-300" checked={value === opt.value} onChange={() => handleRadioChange(name, opt.value)} />
                        <label htmlFor={`${name}-${opt.value}`} className="ml-2 block text-sm text-gray-900 capitalize">{opt.label}</label>
                    </div>
                ))}
            </div>
        </div>
    );
    
    return (
        <Card title={testToEdit ? `Edit Soil Test for ${selectedFarmer?.name}` : 'New Soil Test'}>
            {!testToEdit && <FarmerSearch farmers={farmers} onSelectFarmer={handleSelectFarmer} />}
             {selectedFarmer && (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <Input label="Sample Number" name="sampleNumber" value={test.sampleNumber} onChange={handleChange} />
                        <Input label="Test Date" name="date" type="date" value={test.date} onChange={handleChange} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <SimpleRadioGroup name="waterSource" label="1. Water Source" options={[{value:'rain-fed', label:'Rain-fed'}, {value:'canal', label:'Canal'}, {value:'pond', label:'Pond'}, {value:'well', label:'Well'}, {value:'bore-well', label:'Bore-well'}]} value={test.waterSource} />
                        <SimpleRadioGroup name="soilTexture" label="2. Soil Texture" options={[{value:'light', label:'Light (Sand)'}, {value:'medium', label:'Medium (Loam)'}, {value:'heavy', label:'Heavy (Clay)'}]} value={test.soilTexture} />
                        <SimpleRadioGroup name="limeTest" label="3. Lime Test" options={[{value:'less', label:'Less'}, {value:'moderate', label:'Moderate'}, {value:'high', label:'High'}]} value={test.limeTest} />
                    </div>
                    
                    <h3 className="text-lg font-semibold text-gray-700 mb-4 border-t pt-4">Nutrient Analysis</h3>
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {nutrientDefinitions.map(def => (
                            <SimpleRadioGroup 
                                key={def.key}
                                name={def.key as keyof SoilTest}
                                label={def.label}
                                options={def.options}
                                value={test[def.key as keyof SoilTest] as string}
                            />
                        ))}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                        <div>
                            <label htmlFor="remark" className="block text-sm font-medium text-gray-700 mb-1">Remark</label>
                            <textarea id="remark" name="remark" rows={4} value={test.remark} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 sm:text-sm"></textarea>
                        </div>
                        <div>
                            <label htmlFor="recommendation" className="block text-sm font-medium text-gray-700 mb-1">Recommendation</label>
                            <textarea id="recommendation" name="recommendation" rows={4} value={test.recommendation} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 sm:text-sm"></textarea>
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end space-x-3">
                        {testToEdit && <Button variant="secondary" onClick={onCancelEdit}>Cancel</Button>}
                        <Button onClick={handleSave} icon={<SaveIcon/>}>{testToEdit ? 'Update Test' : 'Save Test'}</Button>
                    </div>
                </>
             )}
        </Card>
    );
};

const SoilTestList: React.FC<{
    soilTests: SoilTest[],
    farmers: Farmer[],
    onEdit: (test: SoilTest) => void,
    onDelete: (id: string) => void,
    onPrint: (test: SoilTest) => void,
}> = ({ soilTests, farmers, onEdit, onDelete, onPrint }) => (
    <Card title="Saved Soil Tests" className="mt-8">
         <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-4 py-3 text-left text-xs">Farmer</th>
                        <th className="px-4 py-3 text-left text-xs">Sample No</th>
                        <th className="px-4 py-3 text-left text-xs">Date</th>
                        <th className="px-4 py-3 text-left text-xs">pH</th>
                        <th className="px-4 py-3 text-left text-xs">Org. Carbon</th>
                        <th className="px-4 py-3 text-left text-xs">Nitrogen</th>
                        <th className="px-4 py-3 text-left text-xs">Actions</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {soilTests.map(test => {
                        const farmer = farmers.find(f => f.serialNumber === test.farmerSerialNumber);
                        return (
                            <tr key={test.id}>
                                <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">{farmer?.name || 'N/A'}</td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm">{test.sampleNumber}</td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm">{test.date}</td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm capitalize">{test.ph.replace('-',' ')}</td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm capitalize">{test.organicCarbon}</td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm capitalize">{test.nitrateNitrogen}</td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                    <Button size="sm" variant="secondary" onClick={() => onEdit(test)} icon={<EditIcon/>}>Edit</Button>
                                    <Button size="sm" variant="danger" onClick={() => onDelete(test.id)} icon={<DeleteIcon/>}>Delete</Button>
                                    <Button size="sm" variant="primary" onClick={() => onPrint(test)} icon={<PrintIcon/>}>Print</Button>
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    </Card>
);


const SoilHealthCard: React.FC<{ test: SoilTest; farmer: Farmer | undefined, onPrinted: () => void }> = ({ test, farmer, onPrinted }) => {
    useEffect(() => {
        window.print();
        onPrinted();
    }, [onPrinted]);
    
    const Checkbox = ({ checked }: {checked: boolean}) => (
        <div className="w-5 h-5 border border-gray-600 flex items-center justify-center mr-1">
            {checked && <span className="font-bold">✓</span>}
        </div>
    );
    
    const renderOptions = (options: {value: string, label: string}[], value: string) => (
        <div className="flex space-x-4 items-center">
            {options.map(opt => (
                <div key={opt.value} className="flex items-center">
                    <Checkbox checked={opt.value === value} />
                    <span>{opt.label}</span>
                </div>
            ))}
        </div>
    );

    return (
        <div className="printable-area bg-white p-8">
            <div className="text-center mb-6">
                <h1 className="text-2xl font-bold uppercase border-b-2 pb-2">Soil Health Card</h1>
                <p>Soil Fertility Health Status</p>
            </div>
            <div className="flex justify-between mb-4 text-sm">
                <p><strong>Farmer's name:</strong> {farmer?.name}</p>
                <p><strong>Region/Area:</strong> {farmer?.village}</p>
            </div>
             <div className="flex justify-between mb-6 text-sm">
                <p><strong>Sample no:</strong> {test.sampleNumber}</p>
                <p><strong>Date:</strong> {test.date}</p>
            </div>

            <div className="space-y-3 mb-6 text-sm">
                <div className="flex items-center">
                    <span className="w-48 font-semibold">1. Water source:</span>
                    {renderOptions([{value:'rain-fed', label:'Rain-fed'}, {value:'canal', label:'Canal'}, {value:'pond', label:'Pond'}, {value:'well', label:'Well'}, {value:'bore-well', label:'Bore-well'}], test.waterSource)}
                </div>
                <div className="flex items-center">
                    <span className="w-48 font-semibold">2. Soil texture:</span>
                     {renderOptions([{value:'light', label:'Light (Sand)'}, {value:'medium', label:'Medium (Loam)'}, {value:'heavy', label:'Heavy (Clay)'}], test.soilTexture)}
                </div>
                <div className="flex items-center">
                    <span className="w-48 font-semibold">3. Lime test:</span>
                     {renderOptions([{value:'less', label:'Less'}, {value:'moderate', label:'Moderate'}, {value:'high',label:'High'}], test.limeTest)}
                </div>
            </div>

            <table className="w-full border-collapse border text-sm">
                 <tbody>
                    {nutrientDefinitions.map(def => {
                        if (def.key === 'ph') {
                            return (
                                <tr key="ph">
                                    <td className="border p-2 font-semibold">4. pH</td>
                                    <td colSpan={4} className="border p-2">
                                        {renderOptions(def.options, test.ph)}
                                    </td>
                                </tr>
                            )
                        }
                        return (
                           <tr key={def.key}>
                                <td className="border p-2 font-semibold">{def.label}</td>
                                {def.options.map((opt:any) => (
                                    <td key={opt.value} className="border p-2">
                                        <div className="flex items-center">
                                            <Checkbox checked={test[def.key as keyof SoilTest] === opt.value} />
                                            <span>{opt.label}</span>
                                        </div>
                                    </td>
                                ))}
                                {/* Fill empty cells for Zinc */}
                                { def.key === 'zinc' && <td className="border p-2"></td> }
                            </tr>
                        )
                    })}
                </tbody>
            </table>
            
            <table className="w-full border-collapse border text-sm mt-6">
                <thead><tr><th className="border p-2 text-left w-1/2">Remark</th><th className="border p-2 text-left w-1/2">Recommendation</th></tr></thead>
                <tbody>
                    <tr>
                        <td className="border p-2 align-top h-24 whitespace-pre-wrap">{test.remark}</td>
                        <td className="border p-2 align-top h-24 whitespace-pre-wrap">{test.recommendation}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
};


// --- Camera Capture Component ---
const CameraCapture: React.FC<{ onCapture: (dataUrl: string) => void }> = ({ onCapture }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);

    useEffect(() => {
        let isMounted = true;
        navigator.mediaDevices.getUserMedia({ video: true })
            .then(mediaStream => {
                if (isMounted && videoRef.current) {
                    videoRef.current.srcObject = mediaStream;
                    setStream(mediaStream);
                }
            })
            .catch(err => console.error("Error accessing camera:", err));

        return () => {
            isMounted = false;
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleCapture = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext('2d');
            context?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
            onCapture(canvas.toDataURL('image/jpeg'));
            stream?.getTracks().forEach(track => track.stop());
        }
    };

    return (
        <div>
            <video ref={videoRef} autoPlay playsInline className="w-full rounded-md shadow"></video>
            <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
            <div className="mt-4 flex justify-end">
                <Button onClick={handleCapture} icon={<CameraIcon />}>Capture</Button>
            </div>
        </div>
    );
};

// --- Crop Activity Log ---
const CropActivityLogForm: React.FC<{
    farmers: Farmer[],
    plantations: Plantation[],
    cropActivities: CropActivity[],
    onSave: (activities: CropActivity[]) => void,
    onPhotoAdd: (activityId: string, photoType: 'live' | 'upload', data: string) => void,
    onLaunchCamera: (activityId: string) => void,
    onViewPhoto: (photoDataUrl: string) => void,
}> = ({ farmers, plantations, cropActivities, onSave, onPhotoAdd, onLaunchCamera, onViewPhoto }) => {
    const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
    const [farmerPlantations, setFarmerPlantations] = useState<Plantation[]>([]);
    const [selectedPlantation, setSelectedPlantation] = useState<Plantation | null>(null);
    const [currentActivities, setCurrentActivities] = useState<CropActivity[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [activityForUpload, setActivityForUpload] = useState<string | null>(null);

    const handleSelectFarmer = (farmer: Farmer | null) => {
        setSelectedFarmer(farmer);
        if (farmer) {
            const relevantPlantations = plantations.filter(p => p.farmerSerialNumber === farmer.serialNumber);
            setFarmerPlantations(relevantPlantations);
            // Reset plantation selection when farmer changes
            setSelectedPlantation(null);
            setCurrentActivities([]);
        } else {
            setFarmerPlantations([]);
            setSelectedPlantation(null);
            setCurrentActivities([]);
        }
    };

    useEffect(() => {
        if (selectedPlantation) {
            const existingActivities = cropActivities.filter(t => t.plantationId === selectedPlantation.id);
            if (existingActivities.length > 0) {
                setCurrentActivities(existingActivities);
            } else {
                // If no activities exist, create them from the template
                const newActivities = SCHEDULE_TEMPLATE.map(task => ({
                    id: `CA${Date.now()}${Math.random()}`,
                    plantationId: selectedPlantation.id,
                    isDone: false,
                    doneDate: '',
                    livePhoto: null,
                    uploadedPhoto: null,
                    completionTimestamp: null,
                    ...task
                }));
                setCurrentActivities(newActivities);
                onSave(newActivities); // Save the newly created schedule immediately
            }
        } else {
            setCurrentActivities([]);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedPlantation, cropActivities]);

    const handleActivityChange = (activityId: string, field: keyof CropActivity, value: any) => {
        setCurrentActivities(prev =>
            prev.map(act => {
                if (act.id === activityId) {
                    const updatedActivity = { ...act, [field]: value };
                    // If 'isDone' is checked, set timestamp
                    if (field === 'isDone' && value === true) {
                        updatedActivity.completionTimestamp = new Date().toLocaleString();
                        updatedActivity.doneDate = new Date().toISOString().split('T')[0];
                    } else if (field === 'isDone' && value === false) {
                        updatedActivity.completionTimestamp = null;
                    }
                    return updatedActivity;
                }
                return act;
            })
        );
    };

    const handleAddRow = () => {
        if (!selectedPlantation) return;
        const newRow: CropActivity = {
            id: `CA${Date.now()}${Math.random()}`,
            plantationId: selectedPlantation.id,
            daysAfterPlanting: '',
            applicationType: 'CUSTOM',
            activity: '',
            quantity: '',
            isDone: false,
            doneDate: '',
            livePhoto: null,
            uploadedPhoto: null,
            completionTimestamp: null,
        };
        setCurrentActivities(prev => [...prev, newRow]);
    };

    const handleDeleteRow = (activityId: string) => {
        setCurrentActivities(prev => prev.filter(act => act.id !== activityId));
    };

    const handleSaveChanges = () => {
        onSave(currentActivities);
        alert('Crop activity schedule saved!');
    };

    const handleUploadClick = (activityId: string) => {
        setActivityForUpload(activityId);
        fileInputRef.current?.click();
    };

    const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0] && activityForUpload) {
            const file = e.target.files[0];
            const base64 = await fileToBase64(file);
            onPhotoAdd(activityForUpload, 'upload', base64);
            setActivityForUpload(null);
            e.target.value = ''; // Reset file input
        }
    };

    return (
        <Card title="Crop Activity Log">
            <FarmerSearch farmers={farmers} onSelectFarmer={handleSelectFarmer} />
            {selectedFarmer && (
                <>
                    {farmerPlantations.length > 0 ? (
                        <div className="mb-4">
                            <Select label="Select Plantation" value={selectedPlantation?.id || ''} onChange={(e) => setSelectedPlantation(farmerPlantations.find(p => p.id === e.target.value) || null)}>
                                <option value="">-- Select a Plantation --</option>
                                {farmerPlantations.map(p => <option key={p.id} value={p.id}>{p.cropName} - {p.plantationDate}</option>)}
                            </Select>
                        </div>
                    ) : <p>This farmer has no plantations.</p>}

                    {selectedPlantation && (
                        <div className="overflow-x-auto">
                            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileSelected} className="hidden" />
                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                <thead className="bg-gray-50">
                                    <tr>
                                        {['Day', 'Type', 'Activity', 'Qty', 'Done', 'Done Date', 'Present Time', 'Photo', 'Actions'].map(h => <th key={h} className="px-3 py-3 text-left text-xs font-medium">{h}</th>)}
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {currentActivities.map(act => (
                                        <tr key={act.id}>
                                            <td className="px-3 py-2"><input type="text" value={act.daysAfterPlanting} onChange={e => handleActivityChange(act.id, 'daysAfterPlanting', e.target.value)} className="w-16 p-1 border rounded" /></td>
                                            <td className="px-3 py-2"><input type="text" value={act.applicationType} onChange={e => handleActivityChange(act.id, 'applicationType', e.target.value)} className="w-24 p-1 border rounded" /></td>
                                            <td className="px-3 py-2"><input type="text" value={act.activity} onChange={e => handleActivityChange(act.id, 'activity', e.target.value)} className="w-48 p-1 border rounded" /></td>
                                            <td className="px-3 py-2"><input type="text" value={act.quantity} onChange={e => handleActivityChange(act.id, 'quantity', e.target.value)} className="w-20 p-1 border rounded" /></td>
                                            <td className="px-3 py-2"><input type="checkbox" checked={act.isDone} onChange={e => handleActivityChange(act.id, 'isDone', e.target.checked)} className="h-5 w-5" /></td>
                                            <td className="px-3 py-2"><input type="date" value={act.doneDate} onChange={e => handleActivityChange(act.id, 'doneDate', e.target.value)} className="p-1 border rounded" /></td>
                                            <td className="px-3 py-2">{act.completionTimestamp}</td>
                                            <td className="px-3 py-2">
                                                <div className="flex items-center space-x-2">
                                                    <Button size="sm" variant="secondary" onClick={() => onLaunchCamera(act.id)}><CameraIcon /></Button>
                                                    <Button size="sm" variant="secondary" onClick={() => handleUploadClick(act.id)}><UploadIcon /></Button>
                                                    {act.livePhoto && <img src={act.livePhoto} alt="Live" className="h-10 w-10 object-cover rounded cursor-pointer" onClick={() => onViewPhoto(act.livePhoto!)} />}
                                                    {act.uploadedPhoto && <img src={act.uploadedPhoto} alt="Uploaded" className="h-10 w-10 object-cover rounded cursor-pointer" onClick={() => onViewPhoto(act.uploadedPhoto!)}/>}
                                                </div>
                                            </td>
                                            <td className="px-3 py-2">
                                                <Button size="sm" variant="danger" onClick={() => handleDeleteRow(act.id)}><DeleteIcon/></Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                             <div className="mt-6 flex justify-between items-center no-print">
                                <Button onClick={handleAddRow} icon={<AddIcon />}>Add Custom Activity</Button>
                                <Button onClick={handleSaveChanges} icon={<SaveIcon />}>Save Changes</Button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </Card>
    );
};


// --- Ledger Form ---
const LedgerForm: React.FC<{
    farmers: Farmer[],
    plantations: Plantation[],
    cropActivities: CropActivity[],
    onViewPhoto: (photoDataUrl: string) => void,
}> = ({ farmers, plantations, cropActivities, onViewPhoto }) => {
    const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
    
    return (
        <div>
            <Card title="Farmer Ledger" className="mb-6 no-print">
                <FarmerSearch farmers={farmers} onSelectFarmer={setSelectedFarmer} />
            </Card>
            {selectedFarmer && (
                <div className="printable-area">
                    <Card title={`Ledger for ${selectedFarmer.name}`}>
                         <h3 className="text-xl font-semibold text-gray-700 mb-4">Plantation Details</h3>
                         {plantations.filter(p => p.farmerSerialNumber === selectedFarmer.serialNumber).map(p => (
                             <div key={p.id} className="bg-green-50 p-4 rounded-lg mb-4 border border-green-200">
                                <p><strong>Crop:</strong> {p.cropName} ({p.variety}) | <strong>Planted on:</strong> {p.plantationDate} | <strong>Area:</strong> {p.plantationLand} Acres</p>
                             </div>
                         ))}

                        <h3 className="text-xl font-semibold text-gray-700 mt-6 mb-4">Completed Activities</h3>
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium">Crop</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium">Day</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium">Activity</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium">Status</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium">Date</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium">Photo</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {plantations.filter(p => p.farmerSerialNumber === selectedFarmer.serialNumber).flatMap(p => 
                                    cropActivities.filter(t => t.plantationId === p.id && t.isDone).map(task => (
                                        <tr key={task.id}>
                                            <td className="px-4 py-4">{p.cropName}</td>
                                            <td className="px-4 py-4">{task.daysAfterPlanting}</td>
                                            <td className="px-4 py-4">{task.applicationType}: {task.activity} {task.quantity}</td>
                                            <td className="px-4 py-4"><span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">Done</span></td>
                                            <td className="px-4 py-4">{task.doneDate}</td>
                                            <td className="px-4 py-4">
                                                {task.livePhoto && <img src={task.livePhoto} alt="Live" className="h-10 w-10 object-cover rounded cursor-pointer" onClick={() => onViewPhoto(task.livePhoto!)} />}
                                                {task.uploadedPhoto && <img src={task.uploadedPhoto} alt="Uploaded" className="h-10 w-10 object-cover rounded cursor-pointer mt-1" onClick={() => onViewPhoto(task.uploadedPhoto!)}/>}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                        <div className="mt-6 flex justify-end no-print">
                            <Button variant="secondary" onClick={() => window.print()} icon={<PrintIcon/>}>Print Ledger</Button>
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
};


// --- Product Master ---
const ProductMasterForm: React.FC<{
    products: Product[],
    onSave: (product: Product) => void,
    onDelete: (id: string) => void,
}> = ({ products, onSave, onDelete }) => {
    const [product, setProduct] = useState<Partial<Product>>({});
    
    const handleSave = () => {
        if (!product.name || !product.rate) {
            alert('Please enter product name and rate.');
            return;
        }
        onSave({ id: `PRD${Date.now()}`, ...product } as Product);
        setProduct({});
    };

    return (
        <Card title="Product Master">
            <div className="space-y-6">
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <h4 className="text-sm font-semibold text-green-900 mb-4">Add New Product</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                        <Input label="Product Name" value={product.name || ''} onChange={e => setProduct(p => ({...p, name: e.target.value}))} required />
                        <Input label="Rate (₹)" type="number" value={product.rate || ''} onChange={e => setProduct(p => ({...p, rate: parseFloat(e.target.value)}))} required />
                        <Input label="Company Name" value={product.company || ''} onChange={e => setProduct(p => ({...p, company: e.target.value}))} />
                        <Button onClick={handleSave} icon={<AddIcon />}>Add Product</Button>
                    </div>
                </div>
                <div className="overflow-x-auto border border-gray-300 rounded-lg">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Product Name</th>
                                <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Rate (₹)</th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Company</th>
                                <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {products.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-4 text-center text-gray-500">No products added yet</td>
                                </tr>
                            ) : (
                                products.map(p => (
                                    <tr key={p.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-3 text-sm text-gray-900 font-medium">{p.name}</td>
                                        <td className="px-6 py-3 text-sm text-right text-gray-900">₹{p.rate.toFixed(2)}</td>
                                        <td className="px-6 py-3 text-sm text-gray-900">{p.company || '-'}</td>
                                        <td className="px-6 py-3 text-center"><Button size="sm" variant="danger" onClick={() => onDelete(p.id)} icon={<DeleteIcon/>}></Button></td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </Card>
    );
};

// --- Sale Form ---
const SaleForm: React.FC<{
    farmers: Farmer[],
    products: Product[],
    onSave: (sale: Sale) => void,
}> = ({ farmers, products, onSave }) => {
    const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
    const [items, setItems] = useState<SaleItem[]>([]);
    const [currentItem, setCurrentItem] = useState<Partial<SaleItem>>({quantity: 1});
    const [paymentType, setPaymentType] = useState<'cash' | 'credit' | 'upi'>('cash');

    const handleProductSelect = (productId: string) => {
        const product = products.find(p => p.id === productId);
        if (product) {
            setCurrentItem(i => ({...i, productId, productName: product.name, rate: product.rate, amount: (i.quantity || 1) * product.rate }));
        }
    };
    
    const handleQuantityChange = (quantity: number) => {
        setCurrentItem(i => ({...i, quantity, amount: quantity * (i.rate || 0)}));
    };
    
    const handleAddItem = () => {
        if(currentItem.productId && currentItem.quantity && currentItem.rate){
            setItems(prev => [...prev, currentItem as SaleItem]);
            setCurrentItem({quantity: 1});
        }
    };

    const handleSaveSale = () => {
        if (!selectedFarmer || items.length === 0) {
            alert('Please select a farmer and add items.');
            return;
        }
        const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
        const newSale: Sale = {
            id: `S${Date.now()}`,
            farmerSerialNumber: selectedFarmer.serialNumber,
            items,
            totalAmount,
            date: new Date().toISOString().split('T')[0],
            paymentType,
        };
        onSave(newSale);
        setSelectedFarmer(null);
        setItems([]);
    };
    
    const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);

    return (
        <Card title="Sale Form">
            <FarmerSearch farmers={farmers} onSelectFarmer={setSelectedFarmer} />
            {selectedFarmer && (
                <div className="printable-area space-y-6">
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <h3 className="text-lg font-bold text-blue-900">Billing to: {selectedFarmer.name}</h3>
                    </div>
                    
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 no-print">
                        <h4 className="text-sm font-semibold text-gray-700 mb-4">Add Items</h4>
                        <div className="grid grid-cols-5 gap-3 items-end">
                            <div>
                                <Select label="Product" onChange={e => handleProductSelect(e.target.value)} value={currentItem.productId || ''}>
                                    <option value="">Select Product</option>
                                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </Select>
                            </div>
                            <div>
                                <Input label="Quantity" type="number" value={currentItem.quantity || ''} onChange={e => handleQuantityChange(parseInt(e.target.value))} />
                            </div>
                            <div>
                                <Input label="Rate" type="number" readOnly value={currentItem.rate || ''} className="bg-gray-100" />
                            </div>
                            <div>
                                <Input label="Amount" type="number" readOnly value={currentItem.amount || ''} className="bg-gray-100" />
                            </div>
                            <Button onClick={handleAddItem} icon={<AddIcon />}>Add</Button>
                        </div>
                    </div>
                    
                    <div className="overflow-x-auto border border-gray-300 rounded-lg">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Product</th>
                                    <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">Qty</th>
                                    <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Rate</th>
                                    <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-6 py-4 text-center text-gray-500">No items added yet</td>
                                    </tr>
                                ) : (
                                    items.map((item, index) => (
                                        <tr key={index} className="hover:bg-gray-50">
                                            <td className="px-6 py-3 text-sm text-gray-900">{item.productName}</td>
                                            <td className="px-6 py-3 text-sm text-center text-gray-900">{item.quantity}</td>
                                            <td className="px-6 py-3 text-sm text-right text-gray-900">₹{item.rate.toFixed(2)}</td>
                                            <td className="px-6 py-3 text-sm text-right font-semibold text-gray-900">₹{item.amount.toFixed(2)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                            <tfoot className="bg-gray-100">
                                <tr>
                                    <td colSpan={3} className="px-6 py-3 text-right text-sm font-bold text-gray-900">Total:</td>
                                    <td className="px-6 py-3 text-right text-lg font-bold text-green-700">₹{totalAmount.toFixed(2)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    <div className="flex justify-between items-end gap-4 bg-gray-50 p-4 rounded-lg no-print">
                        <div className="flex-1">
                            <Select label="Payment Type" value={paymentType} onChange={e => setPaymentType(e.target.value as any)}>
                                <option value="cash">Cash</option>
                                <option value="credit">Credit</option>
                                <option value="upi">UPI</option>
                            </Select>
                        </div>
                        <div className="space-x-3 flex">
                            <Button onClick={handleSaveSale} icon={<SaveIcon/>}>Save Bill</Button>
                            <Button variant="secondary" onClick={() => window.print()} icon={<PrintIcon/>}>Print Bill</Button>
                        </div>
                    </div>
                </div>
            )}
        </Card>
    );
};

// --- Sales Report ---
const SalesReport: React.FC<{
    sales: Sale[]
}> = ({ sales }) => (
    <Card title="Saved Sales">
        <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-300 border border-gray-300">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Farmer</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Items</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase tracking-wider">Total</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Payment</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                    {sales.length === 0 ? (
                        <tr>
                            <td colSpan={5} className="px-6 py-4 text-center text-gray-500">No sales recorded yet</td>
                        </tr>
                    ) : (
                        sales.map(sale => (
                            <tr key={sale.id} className="hover:bg-gray-50 transition">
                                <td className="px-6 py-3 text-sm text-gray-900">{sale.date}</td>
                                <td className="px-6 py-3 text-sm text-gray-900">{sale.farmerSerialNumber}</td>
                                <td className="px-6 py-3 text-sm text-gray-900">{sale.items.map(i => `${i.productName}(${i.quantity})`).join(', ')}</td>
                                <td className="px-6 py-3 text-sm font-semibold text-right text-gray-900">₹{sale.totalAmount.toFixed(2)}</td>
                                <td className="px-6 py-3 text-sm text-gray-900 capitalize">{sale.paymentType}</td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    </Card>
);

// --- Expenditure Form ---
const ExpenditureForm: React.FC<{
    onSave: (exp: Expenditure) => void;
}> = ({ onSave }) => {
    const [exp, setExp] = useState<Partial<Expenditure>>({ paymentType: 'cash', date: new Date().toISOString().split('T')[0] });
    
    const handleSave = () => {
        if (!exp.headName || !exp.amount) {
            alert('Please fill Head Name and Amount');
            return;
        }
        onSave({ id: `E${Date.now()}`, ...exp } as Expenditure);
        setExp({ paymentType: 'cash', date: new Date().toISOString().split('T')[0] });
    };

    return (
        <Card title="Expenditure Form">
            <div className="bg-red-50 p-6 rounded-lg border border-red-200 space-y-4">
                <h4 className="text-sm font-semibold text-red-900">Record Expenditure</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input label="Head Name" value={exp.headName || ''} onChange={e => setExp(p=>({...p, headName: e.target.value}))} placeholder="e.g., Fertilizer, Labor" required />
                    <Input label="Particulars" value={exp.particulars || ''} onChange={e => setExp(p=>({...p, particulars: e.target.value}))} placeholder="Details of expense" />
                    <Input label="Date" type="date" value={exp.date || ''} onChange={e => setExp(p=>({...p, date: e.target.value}))} required />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input label="Amount (₹)" type="number" value={exp.amount || ''} onChange={e => setExp(p=>({...p, amount: parseFloat(e.target.value)}))} placeholder="0.00" required />
                    <Select label="Payment Type" value={exp.paymentType} onChange={e => setExp(p=>({...p, paymentType: e.target.value as any}))} required>
                        <option value="cash">Cash</option>
                        <option value="cheque">Cheque</option>
                    </Select>
                </div>
            </div>
            <div className="mt-6 flex justify-end">
                <Button onClick={handleSave} icon={<SaveIcon />}>Save Expenditure</Button>
            </div>
        </Card>
    );
};

// --- Expenditure Report ---
const ExpenditureReport: React.FC<{
    expenditures: Expenditure[]
}> = ({ expenditures }) => (
    <Card title="Expenditure Report">
        <div className="overflow-x-auto border border-gray-300 rounded-lg">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                    <tr>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Head</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Particulars</th>
                        <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Amount</th>
                        <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Payment</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                    {expenditures.length === 0 ? (
                        <tr>
                            <td colSpan={5} className="px-6 py-4 text-center text-gray-500">No expenditures recorded yet</td>
                        </tr>
                    ) : (
                        expenditures.map(exp => (
                            <tr key={exp.id} className="hover:bg-gray-50">
                                <td className="px-6 py-3 text-sm text-gray-900">{exp.date}</td>
                                <td className="px-6 py-3 text-sm text-gray-900 font-medium">{exp.headName}</td>
                                <td className="px-6 py-3 text-sm text-gray-900">{exp.particulars || '-'}</td>
                                <td className="px-6 py-3 text-sm text-right font-semibold text-gray-900">₹{exp.amount.toFixed(2)}</td>
                                <td className="px-6 py-3 text-sm text-gray-900 capitalize">{exp.paymentType}</td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    </Card>
);

// --- Login Form ---
const LoginForm: React.FC<{ onLogin: (user: User) => void }> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = () => {
    const user = MOCK_USERS.find(u => u.username === username && u.password === password);
    if (user) {
      onLogin(user);
    } else {
      setError('Invalid username or password');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-xl shadow-lg">
            <div>
                <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">Sign in to Agri-Suite</h2>
            </div>
            <div className="space-y-6">
                <Input label="Username" id="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="admin or surveyor" />
                <Input label="Password" id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="password" />
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <div>
                    <Button onClick={handleLogin} className="w-full">Sign in</Button>
                </div>
            </div>
        </div>
    </div>
  );
};


// =================================================================
// Main App Component
// =================================================================

const App = () => {
    const [loggedInUser, setLoggedInUser] = useState<User | null>(null);
    const [currentPage, setCurrentPage] = useState<string>('farmer-registration');
    const [editingFarmer, setEditingFarmer] = useState<Farmer | null>(null);
    const [editingSoilTest, setEditingSoilTest] = useState<SoilTest | null>(null);
    const [printingSoilTest, setPrintingSoilTest] = useState<SoilTest | null>(null);
    const [modalContent, setModalContent] = useState<React.ReactNode | null>(null);
    const [modalTitle, setModalTitle] = useState<string>('');
    const [activityForCamera, setActivityForCamera] = useState<string | null>(null);
    
    // Toast notification state
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

    // Data stores
    const [farmers, setFarmers] = useState<Farmer[]>([]);
    const [plantations, setPlantations] = useState<Plantation[]>([]);
    const [soilTests, setSoilTests] = useState<SoilTest[]>([]);
    const [cropActivities, setCropActivities] = useState<CropActivity[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [sales, setSales] = useState<Sale[]>([]);
    const [expenditures, setExpenditures] = useState<Expenditure[]>([]);
    
    // Load all data from API on initial render
    useEffect(() => {
        const loadData = async () => {
            const [farmersData, plantationsData, soilTestsData, cropActivitiesData, productsData, salesData, expendituresData] = await Promise.all([
                api.getFarmers(),
                api.getPlantations(),
                api.getSoilTests(),
                api.getCropActivities(),
                api.getProducts(),
                api.getSales(),
                api.getExpenditures(),
            ]);
            setFarmers(farmersData);
            setPlantations(plantationsData);
            setSoilTests(soilTestsData);
            setCropActivities(cropActivitiesData);
            setProducts(productsData);
            setSales(salesData);
            setExpenditures(expendituresData);
        };
        loadData();
    }, []);

    // Handlers
    const handleLogin = (user: User) => setLoggedInUser(user);
    const handleLogout = () => setLoggedInUser(null);

    // Farmer Handlers
    const handleSaveFarmer = async (farmer: Farmer) => {
        try {
            const savedFarmer = await api.saveFarmer(farmer);
            if (editingFarmer) {
                setFarmers(farmers => farmers.map(f => f.serialNumber === savedFarmer.serialNumber ? savedFarmer : f));
                setToast({ message: `✅ Farmer "${savedFarmer.name}" updated successfully!`, type: 'success' });
            } else {
                setFarmers(f => [...f, savedFarmer]);
                setToast({ message: `✅ Farmer "${savedFarmer.name}" registered successfully!`, type: 'success' });
            }
            setEditingFarmer(null);
        } catch (error) {
            console.error("Error saving farmer:", error);
            setToast({ message: `❌ Error saving farmer. Check console for details.`, type: 'error' });
        }
    };
    const handleEditFarmer = (farmer: Farmer) => {
        setEditingFarmer(farmer);
        window.scrollTo(0, 0);
    };
     const handleDeleteFarmer = (serialNumber: string) => {
        if (window.confirm('Are you sure you want to delete this farmer? This action cannot be undone.')) {
            api.deleteFarmer(serialNumber).then(() => {
                setFarmers(farmers => farmers.filter(f => f.serialNumber !== serialNumber));
            });
        }
    };

    // Soil Test Handlers
    const handleSaveSoilTest = async (test: SoilTest) => {
        const savedTest = await api.saveSoilTest(test);
        if (editingSoilTest) {
            setSoilTests(tests => tests.map(t => t.id === savedTest.id ? savedTest : t));
        } else {
            setSoilTests(tests => [...tests, savedTest]);
        }
        setEditingSoilTest(null);
    };
    const handleEditSoilTest = (test: SoilTest) => {
        setEditingSoilTest(test);
        window.scrollTo(0, 0);
    };
    const handleDeleteSoilTest = (id: string) => {
        if (window.confirm('Are you sure you want to delete this soil test record?')) {
            api.deleteSoilTest(id).then(() => {
                setSoilTests(tests => tests.filter(t => t.id !== id));
            });
        }
    };
    const handlePrintSoilTest = (test: SoilTest) => {
        setPrintingSoilTest(test);
    };
    
    // Crop Activity Handlers
    const handleSaveCropActivities = async (activitiesToSave: CropActivity[]) => {
        await api.saveCropActivities(activitiesToSave);
        // Refresh all activities to ensure consistency
        const updatedActivities = await api.getCropActivities();
        setCropActivities(updatedActivities);
    };
    
    const handleAddPhoto = async (activityId: string, photoType: 'live' | 'upload', data: string) => {
        const photoTypeKey = photoType === 'live' ? 'livePhoto' : 'uploadedPhoto';
        await api.updateCropActivityPhoto(activityId, photoTypeKey, data);
        const updatedActivities = await api.getCropActivities();
        setCropActivities(updatedActivities);
    };
    
    const handleLaunchCamera = (activityId: string) => {
        setActivityForCamera(activityId);
        setModalTitle('Capture Live Photo');
        setModalContent(<CameraCapture onCapture={handleCapturePhoto} />);
    };
    
    const handleCapturePhoto = (dataUrl: string) => {
        if (activityForCamera) {
            handleAddPhoto(activityForCamera, 'live', dataUrl);
        }
        setModalContent(null);
        setActivityForCamera(null);
    };

    const handleViewPhoto = (photoDataUrl: string) => {
        setModalTitle('View Photo');
        setModalContent(
            <div className="flex flex-col items-center gap-4">
                <img src={photoDataUrl} alt="Activity photo" className="w-96 h-auto rounded" />
                <Button variant="danger" onClick={() => setModalContent(null)}>✕ Close</Button>
            </div>
        );
    };

    // Other Handlers
    const handleAddPlantation = async (p: Plantation) => {
        try {
            const newPlantation = await api.savePlantation(p);
            setPlantations(ps => [...ps, newPlantation]);
            setToast({ message: `✅ Plantation "${p.cropName}" added successfully!`, type: 'success' });
        } catch (error) {
            console.error("Error adding plantation:", error);
            setToast({ message: `❌ Error adding plantation`, type: 'error' });
        }
    };
    const handleAddProduct = async (p: Product) => {
        try {
            const newProduct = await api.saveProduct(p);
            setProducts(ps => [...ps, newProduct]);
            setToast({ message: `✅ Product "${p.name}" added successfully!`, type: 'success' });
        } catch (error) {
            console.error("Error adding product:", error);
            setToast({ message: `❌ Error adding product`, type: 'error' });
        }
    };
    const handleDeleteProduct = (id: string) => {
        api.deleteProduct(id).then(() => setProducts(ps => ps.filter(p => p.id !== id)));
    };
    const handleAddSale = async (s: Sale) => {
        try {
            const newSale = await api.saveSale(s);
            setSales(ss => [...ss, newSale]);
            setToast({ message: `✅ Sale bill saved successfully!`, type: 'success' });
        } catch (error) {
            console.error("Error adding sale:", error);
            setToast({ message: `❌ Error saving sale`, type: 'error' });
        }
    };
    const handleAddExpenditure = async (e: Expenditure) => {
        try {
            const newExpenditure = await api.saveExpenditure(e);
            setExpenditures(es => [...es, newExpenditure]);
            setToast({ message: `✅ Expenditure saved successfully!`, type: 'success' });
        } catch (error) {
            console.error("Error adding expenditure:", error);
            setToast({ message: `❌ Error saving expenditure`, type: 'error' });
        }
    };

    const userNavItems = NAV_ITEMS.filter(item => {
        if (loggedInUser?.role === 'admin') return true;
        return loggedInUser?.permissions.includes(item.id);
    });

    if (!loggedInUser) {
        return <LoginForm onLogin={handleLogin} />;
    }

    const renderPage = () => {
        switch(currentPage) {
            case 'farmer-registration': return (
                <div>
                    <FarmerRegistrationForm 
                        onSave={handleSaveFarmer} 
                        farmerToEdit={editingFarmer}
                        onCancelEdit={() => setEditingFarmer(null)}
                    />
                    <FarmerList 
                        farmers={farmers}
                        onEdit={handleEditFarmer}
                        onDelete={handleDeleteFarmer}
                    />
                </div>
            );
            case 'plantation-application': return <PlantationApplicationForm farmers={farmers} onSave={handleAddPlantation} />;
            case 'soil-testing': return (
                <>
                    {printingSoilTest && <SoilHealthCard test={printingSoilTest} farmer={farmers.find(f => f.serialNumber === printingSoilTest.farmerSerialNumber)} onPrinted={() => setPrintingSoilTest(null)} />}
                    <div className="no-print">
                        <SoilTestingForm
                            farmers={farmers}
                            onSave={handleSaveSoilTest}
                            testToEdit={editingSoilTest}
                            onCancelEdit={() => setEditingSoilTest(null)}
                        />
                        <SoilTestList
                            soilTests={soilTests}
                            farmers={farmers}
                            onEdit={handleEditSoilTest}
                            onDelete={handleDeleteSoilTest}
                            onPrint={handlePrintSoilTest}
                        />
                    </div>
                </>
            );
            case 'crop-activity-log': return <CropActivityLogForm farmers={farmers} plantations={plantations} cropActivities={cropActivities} onSave={handleSaveCropActivities} onPhotoAdd={handleAddPhoto} onLaunchCamera={handleLaunchCamera} onViewPhoto={handleViewPhoto} />;
            case 'ledger-form': return <LedgerForm farmers={farmers} plantations={plantations} cropActivities={cropActivities} onViewPhoto={handleViewPhoto} />;
            case 'product-master': return <ProductMasterForm products={products} onSave={handleAddProduct} onDelete={handleDeleteProduct} />;
            case 'sale-form': return (
                <>
                    <div className="space-y-6">
                        <SaleForm farmers={farmers} products={products} onSave={handleAddSale} />
                        <SalesReport sales={sales} />
                    </div>
                </>
            );
            case 'expenditure-form': return <ExpenditureForm onSave={handleAddExpenditure} />;
            case 'expenditure-report': return <ExpenditureReport expenditures={expenditures} />;
            default: return <FarmerRegistrationForm onSave={handleSaveFarmer} farmerToEdit={null} onCancelEdit={()=>{}} />;
        }
    }
    
    return (
        <div className="flex h-screen bg-gray-100 font-sans">
            <Modal isOpen={!!modalContent} onClose={() => setModalContent(null)} title={modalTitle}>
                {modalContent}
            </Modal>
            {toast && (
                <Toast 
                    message={toast.message} 
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
            <aside className="w-64 bg-gray-800 text-white flex flex-col no-print">
                <div className="h-16 flex items-center justify-center text-2xl font-bold border-b border-gray-700">Agri-Suite</div>
                <nav className="flex-1 px-2 py-4 space-y-2">
                    {userNavItems.map(item => (
                        <a key={item.id} href="#" 
                            onClick={(e) => {e.preventDefault(); setCurrentPage(item.id)}} 
                            className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-md group transition-all duration-200 ${currentPage === item.id ? 'bg-green-600' : 'hover:bg-gray-700'}`}>
                            <item.icon />
                            {item.label}
                        </a>
                    ))}
                </nav>
                <div className="p-2 border-t border-gray-700">
                    <a href="#" onClick={handleLogout} className="flex items-center px-4 py-2.5 text-sm font-medium rounded-md group hover:bg-gray-700">
                        <LogoutIcon />
                        Logout ({loggedInUser.username})
                    </a>
                </div>
            </aside>
            <main className="flex-1 p-8 overflow-y-auto">
                {renderPage()}
            </main>
        </div>
    );
};

export default App;
