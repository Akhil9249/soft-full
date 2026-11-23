import React, { useState, useEffect } from 'react';
import { Navbar } from '../../../components/admin/AdminNavBar';
import Tabs from '../../../components/button/Tabs';
import {
  Building2,
  UserCheck,
  Plus,
  GripVertical,
  Pencil,
  Trash2,
  Check,
  X,
  CheckCircle2,
} from 'lucide-react';

// Default configuration for Department and Employee Type
const SECTIONS = [
  {
    id: 'department',
    name: 'Department',
    icon: Building2,
    title: 'Manage Department',
    subtitle: 'Add and manage custom departments.',
    inputPlaceholder: 'Enter department name',
    listLabel: 'Added Departments',
    defaultItems: [
      { id: 'dep-1', name: 'HR' },
      { id: 'dep-2', name: 'Accounting' },
      { id: 'dep-3', name: 'Sales' },
      { id: 'dep-4', name: 'UI/UX' },
      { id: 'dep-5', name: 'Mern Stack Development' },
      { id: 'dep-6', name: 'Flutter Development' },
      { id: 'dep-7', name: 'Python' },
      { id: 'dep-8', name: 'Data Science' },
      { id: 'dep-9', name: 'Digital Marketing' },
    ],
  },
  {
    id: 'employee_type',
    name: 'Employee type',
    icon: UserCheck,
    title: 'Manage Employee type',
    subtitle: 'Add and manage custom employee types.',
    inputPlaceholder: 'Enter employee type',
    listLabel: 'Added Employee Types',
    defaultItems: [
      { id: 'emp-1', name: 'Permanent' },
      { id: 'emp-2', name: 'Contract' },
      { id: 'emp-3', name: 'Trainer' },
      { id: 'emp-4', name: 'Probation' },
      { id: 'emp-5', name: 'Intern' },
    ],
  },
];

export default function DetaislSettings() {
  const headData = "Settings";
  const [activeTab, setActiveTab] = useState('settings');
  const tabOptions = [
    { value: 'settings', label: 'Settings' }
  ];

  // Active section in the sidebar ('department' | 'employee_type')
  const [activeSectionId, setActiveSectionId] = useState('department');

  // Department items state
  const [departmentItems, setDepartmentItems] = useState(() => {
    try {
      const saved = localStorage.getItem('custom_departments');
      return saved ? JSON.parse(saved) : SECTIONS[0].defaultItems;
    } catch {
      return SECTIONS[0].defaultItems;
    }
  });

  // Employee type items state
  const [employeeTypeItems, setEmployeeTypeItems] = useState(() => {
    try {
      const saved = localStorage.getItem('custom_employee_types');
      return saved ? JSON.parse(saved) : SECTIONS[1].defaultItems;
    } catch {
      return SECTIONS[1].defaultItems;
    }
  });

  const [inputValue, setInputValue] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [toastMessage, setToastMessage] = useState(null);
  const [draggedIndex, setDraggedIndex] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // Sync Department items to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('custom_departments', JSON.stringify(departmentItems));
    } catch (e) {
      console.error('Failed to save custom departments:', e);
    }
  }, [departmentItems]);

  // Sync Employee Type items to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('custom_employee_types', JSON.stringify(employeeTypeItems));
    } catch (e) {
      console.error('Failed to save custom employee types:', e);
    }
  }, [employeeTypeItems]);

  const currentSection = SECTIONS.find((s) => s.id === activeSectionId) || SECTIONS[0];
  const currentItems = activeSectionId === 'department' ? departmentItems : employeeTypeItems;
  const setCurrentItems = activeSectionId === 'department' ? setDepartmentItems : setEmployeeTypeItems;
  const BannerIcon = currentSection.icon;

  // Add Item Handler
  const handleAddItem = (e) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;

    const newItem = {
      id: `${activeSectionId}-${Date.now()}`,
      name: trimmed,
    };

    setCurrentItems((prev) => [...prev, newItem]);
    setInputValue('');
    showToast(`Added "${trimmed}" to ${currentSection.name}`);
  };

  // Delete Item Handler
  const handleDeleteItem = (id, name) => {
    setCurrentItems((prev) => prev.filter((item) => item.id !== id));
    showToast(`Removed "${name}" from ${currentSection.name}`);
  };

  // Start Edit
  const handleStartEdit = (item) => {
    setEditingId(item.id);
    setEditingText(item.name);
  };

  // Save Edit
  const handleSaveEdit = (id) => {
    const trimmed = editingText.trim();
    if (!trimmed) {
      setEditingId(null);
      return;
    }

    setCurrentItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, name: trimmed } : item))
    );
    setEditingId(null);
    showToast(`Updated to "${trimmed}"`);
  };

  // Drag & Drop Handlers
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newItems = [...currentItems];
    const draggedItem = newItems[draggedIndex];
    newItems.splice(draggedIndex, 1);
    newItems.splice(index, 0, draggedItem);

    setDraggedIndex(index);
    setCurrentItems(newItems);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] lg:h-[calc(100vh-8px)] max-h-[calc(100vh-3.5rem)] lg:max-h-[calc(100vh-8px)] overflow-hidden">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-[#0F172A] text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700/80 text-sm font-medium animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-[#FF6B00] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header bar matching standard admin navbar */}
      <div className="shrink-0">
        <Navbar headData={headData} activeTab={activeTab}>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="w-full sm:w-auto">
              <Tabs tabs={tabOptions} activeTab={activeTab} setActiveTab={setActiveTab} />
            </div>
          </div>
        </Navbar>
      </div>

      {/* Main Shell Container */}
      <div className="flex-1 min-h-0 px-2 sm:px-4 lg:px-6 pb-2 sm:pb-3 overflow-hidden">
        <div className="max-w-7xl mx-auto h-full flex flex-col lg:flex-row gap-6 items-stretch min-h-0">

          {/* ================================================================
              LEFT SIDEBAR: Department & Employee Type Selection
             ================================================================ */}
          <aside className="w-full lg:w-[270px] shrink-0 bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-5 shadow-xs flex flex-col min-h-0 overflow-y-auto scrollbar-hide [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {/* Department and Employee Type Navigation Items */}
            <div className="space-y-2.5">
              {SECTIONS.map((sec) => {
                const isActive = activeSectionId === sec.id;
                const count = sec.id === 'department' ? departmentItems.length : employeeTypeItems.length;
                const Icon = sec.icon;

                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setActiveSectionId(sec.id);
                      setInputValue('');
                      setEditingId(null);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition cursor-pointer text-left border ${
                      isActive
                        ? 'bg-[#FFF0E6] text-[#FF6B00] border-orange-200/80 shadow-2xs'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200/70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 stroke-[2.2] ${isActive ? 'text-[#FF6B00]' : 'text-slate-500'}`} />
                      <span className={`text-[13.5px] font-bold ${isActive ? 'text-[#FF6B00]' : 'text-slate-800'}`}>
                        {sec.name}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-black min-w-[22px] text-center transition ${
                        isActive
                          ? 'bg-[#FFE2D1] text-[#E05A00]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* ================================================================
              RIGHT MAIN AREA: Manage Items (Department / Employee Type)
             ================================================================ */}
          <main className="flex-1 min-w-0 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs flex flex-col min-h-0 overflow-y-auto scrollbar-hide [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">

            {/* 1. Header Banner */}
            <div className="bg-[#FFF9F5] border border-orange-100/70 rounded-2xl p-4 sm:p-5 flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF0E6] text-[#FF6B00] flex items-center justify-center shrink-0">
                <BannerIcon className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0F172A] leading-snug">
                  {currentSection.title}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {currentSection.subtitle}
                </p>
              </div>
            </div>

            {/* 2. Input & Add Button Row */}
            <form onSubmit={handleAddItem} className="flex flex-col sm:flex-row items-center gap-3">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={currentSection.inputPlaceholder}
                className="w-full flex-1 px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-[#FF6B00]/20 bg-white transition shadow-2xs"
              />
              <button
                type="submit"
                className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#FF6B00] hover:bg-[#ea580c] text-white font-bold text-sm shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Add</span>
              </button>
            </form>

            {/* 3. Section Title */}
            <h4 className="text-sm sm:text-base font-bold text-[#0F172A] mt-6 mb-3">
              {currentSection.listLabel} ({currentItems.length})
            </h4>

            {/* 4. List of Added Items */}
            <div className="space-y-2.5">
              {currentItems.length === 0 ? (
                <div className="text-center py-10 border border-dashed border-slate-200 rounded-2xl text-slate-400 text-xs">
                  No {currentSection.name.toLowerCase()} items added yet. Enter a name above to get started.
                </div>
              ) : (
                currentItems.map((item, index) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    className={`border border-slate-200/80 rounded-xl px-4 py-3 bg-white flex items-center justify-between transition-all shadow-2xs hover:border-slate-300 ${
                      draggedIndex === index ? 'opacity-50 scale-[0.99] border-[#FF6B00]' : ''
                    }`}
                  >
                    {/* Left: Grip Handle + Item Name (or Edit Input) */}
                    <div className="flex items-center gap-3 flex-1 min-w-0 mr-3">
                      <button
                        type="button"
                        className="text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing p-0.5 shrink-0"
                        title="Drag to reorder"
                      >
                        <GripVertical className="w-4 h-4 stroke-[2.2]" />
                      </button>

                      {editingId === item.id ? (
                        <input
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit(item.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="flex-1 px-2.5 py-1 text-sm font-bold text-slate-900 border border-[#FF6B00] rounded-lg focus:outline-none ring-1 ring-[#FF6B00]"
                        />
                      ) : (
                        <span className="text-sm font-bold text-[#0F172A] truncate">
                          {item.name}
                        </span>
                      )}
                    </div>

                    {/* Right: Action Buttons */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {editingId === item.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(item.id)}
                            className="w-8 h-8 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-600 flex items-center justify-center transition border border-emerald-100 cursor-pointer"
                            title="Save"
                          >
                            <Check className="w-4 h-4 stroke-[2.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-500 flex items-center justify-center transition border border-slate-200 cursor-pointer"
                            title="Cancel"
                          >
                            <X className="w-4 h-4 stroke-[2.5]" />
                          </button>
                        </>
                      ) : (
                        <>
                          {/* Edit Button */}
                          <button
                            type="button"
                            onClick={() => handleStartEdit(item)}
                            className="w-8 h-8 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center transition border border-slate-100 cursor-pointer"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5 stroke-[2.2]" />
                          </button>

                          {/* Delete Button */}
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id, item.name)}
                            className="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 text-red-500 flex items-center justify-center transition border border-red-100/60 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5 stroke-[2.2]" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

          </main>
        </div>
      </div>
    </div>
  );
}

export const DetailsSettings = DetaislSettings;
export const PermissionsManagement = DetaislSettings;
export const PermissionManagement = DetaislSettings;
export { DetaislSettings };
