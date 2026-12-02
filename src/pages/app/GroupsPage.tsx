import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { Group } from '../../types';
import {
  Users2,
  Plus,
  ArrowRight,
  UploadCloud,
  Mail,
  UserPlus,
  CheckCircle,
  FileSpreadsheet,
  AlertCircle,
  X,
} from 'lucide-react';

export const GroupsPage: React.FC = () => {
  const { groups, addGroup, importMembersToGroup, addToast } = useQuizbee();
  const navigate = useNavigate();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id || '');

  // Form states
  const [groupName, setGroupName] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#FF319F');

  // CSV Import simulation state
  const [csvRawText, setCsvRawText] = useState(
    'Name,Email,Role\nMarcus Bell,m.bell@acmecloud.internal,Staff Engineer\nTaylor Wong,t.wong@acmecloud.internal,Product Designer\nSamira Khan,s.khan@acmecloud.internal,QA Lead\nInvalid Row Test,,Missing Email'
  );
  const [parsedRows, setParsedRows] = useState<{ name: string; email: string; role: string; valid: boolean; error?: string }[]>([]);
  const [hasValidated, setHasValidated] = useState(false);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;

    const newGrp = await addGroup({
      name: groupName.trim(),
      code: groupName.substring(0, 4).toUpperCase() + '-26',
      department,
      description: description.trim() || 'Department cohort in Quizbee.',
      color,
    });

    setCreateGroupOpen(false);
    setGroupName('');
    setDescription('');
    if (newGrp) {
      navigate(`/trainer/groups/${newGrp.id}`);
    }
  };

  const handleValidateCsv = () => {
    const lines = csvRawText.trim().split('\n');
    const rows = lines.slice(1).map((line) => {
      const parts = line.split(',').map((p) => p.trim());
      const name = parts[0] || '';
      const email = parts[1] || '';
      const role = parts[2] || 'Team Member';

      const emailValid = email.includes('@') && email.includes('.');
      const valid = Boolean(name && email && emailValid);

      return {
        name,
        email,
        role,
        valid,
        error: !name ? 'Missing Name' : !email ? 'Missing Email' : !emailValid ? 'Invalid Email Syntax' : undefined,
      };
    });

    setParsedRows(rows);
    setHasValidated(true);
  };

  const handleExecuteImport = () => {
    const validMembers = parsedRows.filter((r) => r.valid).map((r) => ({
      name: r.name,
      email: r.email,
      role: r.role,
    }));

    if (validMembers.length === 0) {
      addToast({ type: 'error', title: 'Import Failed', message: 'No valid rows to import.' });
      return;
    }

    importMembersToGroup(selectedGroupId, validMembers);
    setImportModalOpen(false);
    setHasValidated(false);
  };

  return (
    <div className="flex h-screen bg-[#FFF8F4] overflow-hidden">
      {/* Workspace Sidebar */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10 w-64">
            <Sidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AppHeader
          onToggleSidebar={() => setMobileSidebarOpen(true)}
          title="Departments & Groups"
          subtitle="Organize learners into cohorts, manage bulk rosters, and assign targeted training."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-[#3D172D]">Organization Roster</h2>
                <p className="text-xs text-[#756873]">
                  Group employees by department, location, or new-hire hiring cohorts.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => {
                    setImportModalOpen(true);
                    handleValidateCsv();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold text-[#3D172D] bg-white border border-[#E8DDE4] hover:bg-[#F5EFF2] transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Bulk CSV Import</span>
                </button>

                <button
                  onClick={() => setCreateGroupOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-sm hover:scale-105 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#3D172D]" />
                  <span>Create Department</span>
                </button>
              </div>
            </div>

            {/* Groups Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {groups.map((group) => (
                <div
                  key={group.id}
                  className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 rounded-full"
                          style={{ backgroundColor: group.color || '#FF319F' }}
                        />
                        <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-[#F5EFF2] text-[#756873]">
                          {group.code}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-[#3D172D]">
                        {group.memberCount} members
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-[#3D172D] group-hover:text-[#FF319F] transition-colors">
                      {group.name}
                    </h3>
                    <p className="text-xs text-[#756873] line-clamp-2">
                      {group.description}
                    </p>
                  </div>

                  {/* Sample members thumbnail pills */}
                  <div className="pt-3 border-t border-[#F5EFF2] space-y-3">
                    <div className="flex items-center -space-x-2">
                      {group.members.slice(0, 4).map((m, idx) => (
                        <div
                          key={m.id}
                          className="w-7 h-7 rounded-full bg-[#3D172D] text-white border-2 border-white text-[10px] font-bold flex items-center justify-center"
                          title={m.name}
                        >
                          {m.name.charAt(0)}
                        </div>
                      ))}
                      {group.members.length > 4 && (
                        <div className="w-7 h-7 rounded-full bg-[#F5EFF2] border-2 border-white text-[10px] font-bold text-[#756873] flex items-center justify-center">
                          +{group.members.length - 4}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[11px] text-[#756873]">Dept: {group.department}</span>
                      <Link
                        to={`/trainer/groups/${group.id}`}
                        className="font-extrabold text-[#FF319F] hover:underline flex items-center gap-1"
                      >
                        <span>View Cohort</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Create Group Modal */}
      {createGroupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-[#E8DDE4] animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#F5EFF2] pb-3">
              <h3 className="text-base font-extrabold text-[#3D172D]">Create Department / Cohort</h3>
              <button onClick={() => setCreateGroupOpen(false)}>
                <X className="w-5 h-5 text-[#756873]" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Group Name</label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. EMEA Enterprise Sales Enablement"
                  required
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                >
                  <option value="Engineering">Engineering & DevOps</option>
                  <option value="Sales">Sales & Business Dev</option>
                  <option value="Customer Success">Customer Success & Support</option>
                  <option value="People & L&D">People & Human Resources</option>
                  <option value="Finance">Finance & Legal</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Cohort goals and learning tracks..."
                  rows={2}
                  className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-[#E8DDE4]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F5EFF2]">
                <button
                  type="button"
                  onClick={() => setCreateGroupOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#756873]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F]"
                >
                  Create Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Bulk Import Modal with Validation Preview */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-[#E8DDE4] animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#F5EFF2] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-base font-extrabold text-[#3D172D]">
                    Bulk Import Learner Roster (CSV / XLSX)
                  </h3>
                </div>
                <p className="text-xs text-[#756873]">
                  Validate rows and inspect error syntax before importing into your team.
                </p>
              </div>
              <button onClick={() => setImportModalOpen(false)}>
                <X className="w-5 h-5 text-[#756873]" />
              </button>
            </div>

            {/* Target Group Picker */}
            <div>
              <label className="block text-xs font-bold text-[#3D172D] mb-1">Select Target Department</label>
              <select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.department})
                  </option>
                ))}
              </select>
            </div>

            {/* Raw CSV Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#3D172D]">CSV Data (Header: Name, Email, Role)</label>
                <button
                  onClick={handleValidateCsv}
                  className="text-[11px] font-bold text-[#FF319F] hover:underline"
                >
                  Re-check Rows
                </button>
              </div>
              <textarea
                value={csvRawText}
                onChange={(e) => {
                  setCsvRawText(e.target.value);
                  setHasValidated(false);
                }}
                rows={4}
                className="w-full font-mono text-xs p-3 rounded-xl border border-[#E8DDE4] bg-[#F5EFF2]"
              />
            </div>

            {/* Parsed & Validated Rows Preview */}
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#3D172D]">
                Row Validation Preview ({parsedRows.filter((r) => r.valid).length} Valid, {parsedRows.filter((r) => !r.valid).length} Errors)
              </p>
              <div className="max-h-40 overflow-y-auto border border-[#E8DDE4] rounded-xl divide-y divide-[#F5EFF2] text-xs">
                {parsedRows.map((row, idx) => (
                  <div
                    key={idx}
                    className={`p-2.5 flex items-center justify-between ${
                      row.valid ? 'bg-emerald-50/40 text-[#21151E]' : 'bg-rose-50 text-rose-900 font-semibold'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {row.valid ? (
                        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <span>{row.name || 'Unnamed'}</span>
                      <span className="font-mono text-[#756873]">({row.email || 'No email'})</span>
                    </div>
                    {row.error && <span className="text-[11px] text-rose-600">{row.error}</span>}
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-[#F5EFF2]">
              <button
                onClick={() => setImportModalOpen(false)}
                className="text-xs font-bold text-[#756873]"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteImport}
                disabled={parsedRows.filter((r) => r.valid).length === 0}
                className="px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] disabled:opacity-50"
              >
                Import {parsedRows.filter((r) => r.valid).length} Valid Members
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

