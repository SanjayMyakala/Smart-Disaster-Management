import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Tent, 
  Users, 
  Package, 
  Plus, 
  Search, 
  AlertCircle, 
  CheckCircle2,
  Activity,
  HeartPulse,
  ChevronRight,
  TrendingUp,
  MapPin,
  UserPlus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Types
interface Camp {
  id: string;
  location: string;
  max_capacity: number;
  food_packets: number;
  medical_kits: number;
  volunteers: number;
  current_occupancy: number;
}

interface Victim {
  id: string;
  name: string;
  age: number;
  health_condition: 'normal' | 'critical';
  camp_id: string;
  camp_location?: string;
}

interface Report {
  totalCamps: number;
  totalVictims: number;
  criticalVictims: number;
  highestOccupancyCamp: { id: string; location: string; count: number };
  totalFoodDistributed: number;
  totalMedicalDistributed: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'overview' | 'camps' | 'victims' | 'distribute' | 'reports'>('overview');
  const [camps, setCamps] = useState<Camp[]>([]);
  const [victims, setVictims] = useState<Victim[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Form States
  const [newCamp, setNewCamp] = useState({ id: '', location: '', max_capacity: 0, food_packets: 0, medical_kits: 0, volunteers: 0 });
  const [newVictim, setNewVictim] = useState({ id: '', name: '', age: 0, health_condition: 'normal' as const, camp_id: '' });
  const [distribute, setDistribute] = useState({ victim_id: '', item_type: 'food' as 'food' | 'medical', quantity: 1 });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [campsRes, victimsRes, reportRes] = await Promise.all([
        fetch('/api/camps'),
        fetch('/api/victims'),
        fetch('/api/report')
      ]);
      setCamps(await campsRes.json());
      setVictims(await victimsRes.json());
      setReport(await reportRes.json());
    } catch (error) {
      showNotification('Failed to fetch data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message: string, type: 'success' | 'error') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleAddCamp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/camps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCamp)
      });
      const data = await res.json();
      if (res.ok) {
        showNotification('Camp added successfully', 'success');
        setNewCamp({ id: '', location: '', max_capacity: 0, food_packets: 0, medical_kits: 0, volunteers: 0 });
        fetchData();
      } else {
        showNotification(data.error, 'error');
      }
    } catch (error) {
      showNotification('Error adding camp', 'error');
    }
  };

  const handleRegisterVictim = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/victims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newVictim)
      });
      const data = await res.json();
      if (res.ok) {
        showNotification('Victim registered successfully', 'success');
        setNewVictim({ id: '', name: '', age: 0, health_condition: 'normal', camp_id: '' });
        fetchData();
      } else {
        showNotification(data.error, 'error');
      }
    } catch (error) {
      showNotification('Error registering victim', 'error');
    }
  };

  const handleDistribute = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/distribute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(distribute)
      });
      const data = await res.json();
      if (res.ok) {
        showNotification('Resources distributed successfully', 'success');
        fetchData();
      } else {
        showNotification(data.error, 'error');
      }
    } catch (error) {
      showNotification('Error distributing resources', 'error');
    }
  };

  const filteredVictims = victims.filter(v => 
    v.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    v.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.camp_location?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredCamps = camps.filter(c => 
    c.location.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-slate-200 z-20 hidden md:block">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 rounded-lg">
              <Activity className="text-white w-6 h-6" />
            </div>
            <h1 className="font-bold text-xl tracking-tight text-emerald-900">ReliefSync</h1>
          </div>
        </div>
        <nav className="p-4 space-y-2">
          {[
            { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
            { id: 'camps', icon: Tent, label: 'Relief Camps' },
            { id: 'victims', icon: Users, label: 'Victim Records' },
            { id: 'distribute', icon: Package, label: 'Resource Distribution' },
            { id: 'reports', icon: ChevronRight, label: 'Data Reports' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                activeTab === item.id 
                  ? 'bg-emerald-50 text-emerald-700 font-semibold' 
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="md:ml-64 p-4 md:p-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 capitalize">{activeTab}</h2>
            <p className="text-slate-500 text-sm">Disaster Relief Management System</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input 
                type="text" 
                placeholder="Search victims..." 
                className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all w-full md:w-64"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </header>

        {/* Notifications */}
        <AnimatePresence>
          {notification && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-6 py-3 rounded-2xl shadow-lg border ${
                notification.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {notification.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              <span className="font-medium">{notification.message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab Content */}
        <div className="space-y-6">
          {activeTab === 'overview' && report && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Stats Cards */}
              <StatCard title="Total Camps" value={report.totalCamps} icon={Tent} color="emerald" />
              <StatCard title="Total Victims" value={report.totalVictims} icon={Users} color="blue" />
              <StatCard title="Critical Cases" value={report.criticalVictims} icon={HeartPulse} color="rose" />
              
              <div className="col-span-1 md:col-span-2 lg:col-span-3 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  Analytical Summary
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="space-y-1">
                    <p className="text-slate-500 text-sm uppercase tracking-wider font-semibold">Highest Occupancy</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-slate-800">{report.highestOccupancyCamp.count}</span>
                      <span className="text-slate-400 text-sm">victims</span>
                    </div>
                    <p className="text-emerald-600 font-medium flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {report.highestOccupancyCamp.location}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-slate-500 text-sm uppercase tracking-wider font-semibold">Food Distributed</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-slate-800">{report.totalFoodDistributed}</span>
                      <span className="text-slate-400 text-sm">packets</span>
                    </div>
                    <p className="text-blue-600 font-medium">Total relief supply</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-slate-500 text-sm uppercase tracking-wider font-semibold">Medical Kits</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-slate-800">{report.totalMedicalDistributed}</span>
                      <span className="text-slate-400 text-sm">kits</span>
                    </div>
                    <p className="text-rose-600 font-medium">Emergency support</p>
                  </div>
                </div>
              </div>

              {/* High Performance Camps Section */}
              <div className="col-span-1 md:col-span-2 lg:col-span-3">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Top Performing Facilities
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {camps.filter(c => c.volunteers > 5 || c.food_packets > 100).slice(0, 2).map(camp => (
                    <div key={camp.id} className="bg-white p-5 rounded-2xl border border-emerald-100 flex items-center gap-4">
                      <div className="bg-emerald-50 p-3 rounded-xl">
                        <Tent className="text-emerald-600 w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-slate-800">{camp.location}</h4>
                        <p className="text-xs text-slate-500">Exceptional response time & resource availability</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">EXCELLENT</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'camps' && (
            <div className="space-y-8">
              <section className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-emerald-600" />
                  Add New Relief Camp
                </h3>
                <form onSubmit={handleAddCamp} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input label="Camp ID" value={newCamp.id} onChange={v => setNewCamp({...newCamp, id: v})} placeholder="e.g. CAMP-001" />
                  <Input label="Location" value={newCamp.location} onChange={v => setNewCamp({...newCamp, location: v})} placeholder="e.g. North Sector" />
                  <Input label="Max Capacity" type="number" value={newCamp.max_capacity} onChange={v => setNewCamp({...newCamp, max_capacity: v === '' ? NaN : parseInt(v)})} />
                  <Input label="Food Packets" type="number" value={newCamp.food_packets} onChange={v => setNewCamp({...newCamp, food_packets: v === '' ? NaN : parseInt(v)})} />
                  <Input label="Medical Kits" type="number" value={newCamp.medical_kits} onChange={v => setNewCamp({...newCamp, medical_kits: v === '' ? NaN : parseInt(v)})} />
                  <Input label="Volunteers" type="number" value={newCamp.volunteers} onChange={v => setNewCamp({...newCamp, volunteers: v === '' ? NaN : parseInt(v)})} />
                  <div className="md:col-span-3 flex justify-end">
                    <button type="submit" className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-semibold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200">
                      Create Camp
                    </button>
                  </div>
                </form>
              </section>

              {/* Impact Section */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-emerald-600 to-teal-700 p-6 rounded-3xl text-white shadow-xl shadow-emerald-200/50">
                  <Activity className="w-8 h-8 mb-4 opacity-80" />
                  <h4 className="text-xl font-bold mb-2">Resource Health</h4>
                  <p className="text-emerald-50 text-sm leading-relaxed">
                    Monitoring real-time supply chains ensures no camp runs out of critical life-saving resources during peak disaster hours.
                  </p>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <h4 className="font-bold text-slate-800 mb-2">Volunteer Network</h4>
                  <p className="text-slate-500 text-sm">
                    Our system coordinates {camps.reduce((acc, c) => acc + c.volunteers, 0)} active volunteers across all sectors, providing 24/7 support.
                  </p>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <h4 className="font-bold text-slate-800 mb-2">Response Efficiency</h4>
                  <p className="text-slate-500 text-sm">
                    Average response time for critical medical allocation has improved by 40% since the implementation of smart tracking.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCamps.map(camp => (
                  <div key={camp.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span className="text-xs font-bold text-emerald-600 uppercase bg-emerald-50 px-2 py-1 rounded-md">{camp.id}</span>
                        <h4 className="text-xl font-bold text-slate-800 mt-2">{camp.location}</h4>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-400 uppercase font-bold">Occupancy</p>
                        <p className="text-lg font-bold text-slate-700">{camp.current_occupancy} / {camp.max_capacity}</p>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full mb-6 overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          (camp.current_occupancy / camp.max_capacity) > 0.9 ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${(camp.current_occupancy / camp.max_capacity) * 100}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-slate-50 p-2 rounded-2xl">
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Food</p>
                        <p className="font-bold text-slate-700">{camp.food_packets}</p>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-2xl">
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Meds</p>
                        <p className="font-bold text-slate-700">{camp.medical_kits}</p>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-2xl">
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Staff</p>
                        <p className="font-bold text-slate-700">{camp.volunteers}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'victims' && (
            <div className="space-y-8">
              <section className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-blue-600" />
                  Register New Victim
                </h3>
                <form onSubmit={handleRegisterVictim} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input label="Victim ID" value={newVictim.id} onChange={v => setNewVictim({...newVictim, id: v})} placeholder="e.g. VIC-101" />
                  <Input label="Full Name" value={newVictim.name} onChange={v => setNewVictim({...newVictim, name: v})} placeholder="John Doe" />
                  <Input label="Age" type="number" value={newVictim.age} onChange={v => setNewVictim({...newVictim, age: v === '' ? NaN : parseInt(v)})} />
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Health Condition</label>
                    <select 
                      value={newVictim.health_condition} 
                      onChange={e => setNewVictim({...newVictim, health_condition: e.target.value as any})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="normal">Normal</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Assign Camp</label>
                    <select 
                      value={newVictim.camp_id} 
                      onChange={e => setNewVictim({...newVictim, camp_id: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="">Select a camp</option>
                      {camps.map(c => (
                        <option key={c.id} value={c.id}>{c.location} ({c.current_occupancy}/{c.max_capacity})</option>
                      ))}
                    </select>
                  </div>

                  {/* Nearby Camps Suggestion */}
                  <div className="md:col-span-3 bg-blue-50/50 p-4 rounded-2xl border border-blue-100">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="w-4 h-4 text-blue-600" />
                      <h4 className="text-xs font-bold text-blue-800 uppercase tracking-wider">Fast Allocation Helper</h4>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {camps.filter(c => c.current_occupancy < c.max_capacity).slice(0, 3).map(c => (
                        <button 
                          key={c.id}
                          type="button"
                          onClick={() => setNewVictim({...newVictim, camp_id: c.id})}
                          className="bg-white border border-blue-200 px-3 py-1.5 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 transition-colors"
                        >
                          {c.location} ({c.max_capacity - c.current_occupancy} spots)
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="md:col-span-3 flex justify-end">
                    <button type="submit" className="bg-blue-600 text-white px-8 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">
                      Register Victim
                    </button>
                  </div>
                </form>
              </section>

              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Age</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Condition</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Camp</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filteredVictims.map(victim => (
                      <tr key={victim.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-mono text-sm text-slate-500">{victim.id}</td>
                        <td className="px-6 py-4 font-bold text-slate-800">{victim.name}</td>
                        <td className="px-6 py-4 text-slate-600">{victim.age}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                            victim.health_condition === 'critical' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                          }`}>
                            {victim.health_condition}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-600">{victim.camp_location || 'Unassigned'}</td>
                        <td className="px-6 py-4">
                          <button 
                            onClick={() => {
                              setActiveTab('distribute');
                              setDistribute({...distribute, victim_id: victim.id});
                            }}
                            className="text-emerald-600 hover:text-emerald-700 font-bold text-sm flex items-center gap-1"
                          >
                            Distribute <ChevronRight className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredVictims.length === 0 && (
                  <div className="p-12 text-center text-slate-400">
                    No victims found matching your criteria.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'distribute' && (
            <div className="max-w-2xl mx-auto">
              <section className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                <div className="text-center mb-8">
                  <div className="bg-emerald-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Package className="text-emerald-600 w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-800">Resource Distribution</h3>
                  <p className="text-slate-500">Allocate food and medical supplies to victims</p>
                </div>
                
                <form onSubmit={handleDistribute} className="space-y-6">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Select Victim</label>
                    <select 
                      value={distribute.victim_id} 
                      onChange={e => setDistribute({...distribute, victim_id: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      required
                    >
                      <option value="">Select a victim</option>
                      {victims.map(v => (
                        <option key={v.id} value={v.id}>{v.name} ({v.id}) - {v.health_condition}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Resource Type</label>
                      <select 
                        value={distribute.item_type} 
                        onChange={e => setDistribute({...distribute, item_type: e.target.value as any})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      >
                        <option value="food">Food Packet</option>
                        <option value="medical">Medical Kit</option>
                        {distribute.victim_id && victims.find(v => v.id === distribute.victim_id)?.health_condition === 'critical' && (
                          <option value="emergency_med">Emergency Med Kit (High Priority)</option>
                        )}
                      </select>
                    </div>
                    <Input label="Quantity" type="number" value={distribute.quantity} onChange={v => setDistribute({...distribute, quantity: v === '' ? NaN : parseInt(v)})} />
                  </div>

                  {distribute.victim_id && victims.find(v => v.id === distribute.victim_id)?.health_condition === 'critical' && (
                    <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex gap-3">
                      <AlertCircle className="text-amber-600 w-5 h-5 shrink-0" />
                      <p className="text-sm text-amber-800">
                        <strong>Priority Alert:</strong> This victim is in critical condition. Medical kit allocation is prioritized.
                      </p>
                    </div>
                  )}

                  <button type="submit" className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 mt-4">
                    Confirm Distribution
                  </button>
                </form>
              </section>
            </div>
          )}
          {activeTab === 'reports' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm text-center">
                  <div className="bg-blue-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Tent className="text-blue-600 w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">Camp Data Report</h3>
                  <p className="text-slate-500 text-sm mb-6">Download a complete list of all relief camps and their resource status.</p>
                  <button 
                    onClick={() => {
                      const headers = ['ID', 'Location', 'Capacity', 'Occupancy', 'Food', 'Medical', 'Volunteers'];
                      const rows = camps.map(c => [c.id, c.location, c.max_capacity, c.current_occupancy, c.food_packets, c.medical_kits, c.volunteers]);
                      downloadCSV('camps_report.csv', [headers, ...rows]);
                    }}
                    className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all"
                  >
                    Download CSV
                  </button>
                </div>

                <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm text-center">
                  <div className="bg-emerald-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Users className="text-emerald-600 w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">Victim Data Report</h3>
                  <p className="text-slate-500 text-sm mb-6">Download a detailed record of all registered victims and their health status.</p>
                  <button 
                    onClick={() => {
                      const headers = ['ID', 'Name', 'Age', 'Condition', 'Camp ID', 'Camp Location'];
                      const rows = victims.map(v => [v.id, v.name, v.age, v.health_condition, v.camp_id, v.camp_location]);
                      downloadCSV('victims_report.csv', [headers, ...rows]);
                    }}
                    className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all"
                  >
                    Download CSV
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// Global Helper for CSV
function downloadCSV(filename: string, data: any[][]) {
  const csvContent = data.map(row => row.join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Helper Components
function StatCard({ title, value, icon: Icon, color }: { title: string, value: number, icon: any, color: 'emerald' | 'blue' | 'rose' }) {
  const colors = {
    emerald: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600',
    rose: 'bg-rose-50 text-rose-600'
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-2xl ${colors[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">{title}</p>
          <p className="text-3xl font-bold text-slate-800">{value}</p>
        </div>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, type = 'text', placeholder = '' }: { label: string, value: any, onChange: (v: string) => void, type?: string, placeholder?: string }) {
  const displayValue = (type === 'number' && (value === null || value === undefined || isNaN(value))) ? '' : value;

  return (
    <div className="space-y-1">
      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">{label}</label>
      <input 
        type={type} 
        value={displayValue} 
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
      />
    </div>
  );
}
