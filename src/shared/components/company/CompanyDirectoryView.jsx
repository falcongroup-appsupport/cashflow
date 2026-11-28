import { useState, useMemo } from "react";
import {
  Building2,
  Search,
  ChevronRight,
  Layers,
  ArrowRight,
  CheckCircle2,
  Download,
  CreditCard,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import { cn } from "../../utils/cn";
import { formatAmount } from "../../utils/formatCurrency";
import { Loader } from "../feedback/Loader";
import { ErrorState } from "../feedback/ErrorState";

export function CompanyDirectoryView({
  title = "Select Company",
  subtitle = "Choose an entity to view and manage its financial register records.",
  moduleName = "Register",
  companies = [],
  companySummaries = null,
  grandSummary = null,
  loading = false,
  error = null,
  onRetry,
  onSelectCompany,
  onSelectAll,
  onExport,
}) {
  const [search, setSearch] = useState("");

  const filteredCompanies = useMemo(() => {
    if (!search.trim()) return companies;
    const q = search.toLowerCase().trim();
    return companies.filter((c) => {
      const code = String(c.code || "").toLowerCase();
      const entity = String(c.businessEntity || c.name || "").toLowerCase();
      const desc = String(c.description || "").toLowerCase();
      return code.includes(q) || entity.includes(q) || desc.includes(q);
    });
  }, [companies, search]);

  if (loading) {
    return <Loader label={`Loading company directory for ${moduleName}...`} />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load company listing"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  return (
    <div className="space-y-4.5">
      {/* Top Banner & Search Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 pb-1 border-b border-stone-200/60 dark:border-stone-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1 max-w-2xl">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Live Search */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by code or company name..."
              className="w-full h-9 pl-9 pr-3 text-xs sm:text-sm rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-hidden focus:border-[#C88A35] transition-colors"
            />
          </div>

          {onSelectAll && (
            <button
              onClick={onSelectAll}
              type="button"
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141923] text-stone-700 dark:text-stone-200 text-xs font-semibold hover:border-[#C88A35] transition-colors cursor-pointer shrink-0"
              title="View consolidated data across all companies"
            >
              <Layers className="h-3.5 w-3.5 text-[#C88A35]" />
              <span className="hidden sm:inline">Consolidated</span>
              <span>(All)</span>
            </button>
          )}

          {onExport && (
            <button
              onClick={onExport}
              type="button"
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg border border-[#E6E4DD] dark:border-stone-700 bg-[#FAF9F5] dark:bg-[#141923] text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100/70 dark:hover:bg-stone-800 text-xs font-semibold shadow-2xs transition-colors cursor-pointer shrink-0"
              title="Export all company details and register data to Excel"
            >
              <Download className="h-3.5 w-3.5 text-[#C88A35]" />
              <span>Export Excel</span>
            </button>
          )}
        </div>
      </div>

      {/* Optional Grand Summary KPI Banner */}
      {grandSummary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white dark:bg-[#141923] p-3.5 rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs">
          <div className="border-r border-stone-200/60 dark:border-stone-800 pr-3">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Total Cheques (All Entities)
            </span>
            <span className="text-lg sm:text-xl font-mono font-bold text-stone-900 dark:text-stone-100">
              {grandSummary.totalCheques ?? grandSummary.count ?? 0}
            </span>
          </div>

          <div className="border-r border-stone-200/60 dark:border-stone-800 pr-3">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Total Manager Cheques Volume
            </span>
            <span className="text-lg sm:text-xl font-mono font-bold text-[#C88A35]">
              {formatAmount(grandSummary.totalAmount ?? grandSummary.amount ?? 0)}
            </span>
          </div>

          <div className="border-r border-stone-200/60 dark:border-stone-800 pr-3">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Cleared Volume
            </span>
            <span className="text-lg sm:text-xl font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {formatAmount(grandSummary.clearedAmount ?? grandSummary.cleared ?? 0)}
            </span>
          </div>

          <div>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Uncleared Balance / PDC
            </span>
            <span className="text-lg sm:text-xl font-mono font-bold text-rose-600 dark:text-rose-400">
              {formatAmount(grandSummary.unclearedAmount ?? grandSummary.balance ?? grandSummary.balanceAmount ?? 0)}
            </span>
          </div>
        </div>
      )}

      {/* Structured Company Directory Table */}
      <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs overflow-hidden">
        {filteredCompanies.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Building2 className="h-10 w-10 text-stone-300 dark:text-stone-600 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-stone-800 dark:text-stone-200">
              No companies match your search
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Try adjusting your search criteria or clear the search input.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto relative">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#f1f1f1] dark:border-[#262E3F] bg-stone-50/75 dark:bg-[#191F2B] text-stone-600 dark:text-stone-300 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-4 w-14 text-center">#</th>
                  <th className="py-3.5 px-4 w-36 ">Company Code</th>
                  <th className="py-3.5 px-4 w-100 ">Company Name</th>
                  <th className="py-3.5 px-4 ">Description / Scope</th>
                  {companySummaries && (
                    <th className="py-3.5 px-4 text-right w-44">Summary & Exposure</th>
                  )}
                  <th className="py-3.5 px-4 w-28 text-center">Status</th>
                  <th className="py-3.5 px-4 w-64 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-[#1E2533]">
                {filteredCompanies.map((company, index) => {
                  const entityName = company.businessEntity || company.name || company.code;
                  const entityDesc =
                    company.description || "Registered Corporate Operating Entity";

                  return (
                    <tr
                      key={company.id}
                      onClick={() => onSelectCompany(company)}
                      className={cn(
                        "relative transition-all duration-150 cursor-pointer group select-none",
                        "hover:bg-[#EEF2F6] dark:hover:bg-[#1C2537]",
                        index % 2 === 0 ? "bg-white dark:bg-[#141923]" : "bg-stone-50/35 dark:bg-[#161B26]"
                      )}
                    >
                      {/* Index Column with subtle active indicator */}
                      <td className="py-3.5 px-4 text-center text-stone-400 group-hover:text-stone-700 dark:text-stone-500 dark:group-hover:text-stone-300 font-mono text-[11px] font-semibold">
                        {index + 1}
                      </td>

                      {/* Company Code Badge - High-Contrast Charcoal / Navy on Hover */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold font-mono tracking-tight bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 group-hover:bg-[#1E1C1A] group-hover:text-white group-hover:border-[#1E1C1A] dark:group-hover:bg-[#2A374F] dark:group-hover:text-white dark:group-hover:border-[#3D4F72] transition-colors duration-150">
                          {company.code || `ID:${company.id}`}
                        </span>
                      </td>

                      {/* Company Name - Reduced width with clean truncation */}
                      <td className="py-3.5 px-4 max-w-[220px]">
                        <span className="text-sm font-bold text-stone-900 group-hover:text-black dark:text-stone-100 dark:group-hover:text-white tracking-tight truncate block transition-colors duration-150" title={entityName}>
                          {entityName}
                        </span>
                      </td>

                      {/* Description / Scope - Clear Slate Text */}
                      <td className="py-3.5 px-4 text-xs text-stone-500 group-hover:text-stone-700 dark:text-stone-400 dark:group-hover:text-stone-200 max-w-md truncate transition-colors duration-150">
                        {entityDesc}
                      </td>

                      {/* Optional Summary Metric Column */}
                      {companySummaries && (() => {
                        const sum = companySummaries[company.id];
                        if (!sum) {
                          return (
                            <td className="py-3.5 px-4 text-right text-stone-400 font-mono text-[11px]">
                              —
                            </td>
                          );
                        }
                        const amt = Number(sum.totalAmount ?? sum.amount ?? 0);
                        const cnt = sum.totalCheques ?? sum.count ?? 0;
                        const unclr = sum.unclearedAmount ?? sum.balance ?? sum.balanceAmount;
                        return (
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="flex flex-col items-end">
                              <span className="font-mono font-bold text-stone-900 dark:text-stone-100">
                                {formatAmount(amt)}
                              </span>
                              <span className="text-[10px] text-stone-500 dark:text-stone-400 font-mono">
                                {cnt} {cnt === 1 ? "cheque" : "cheques"}
                                {unclr != null && Number(unclr) > 0 && (
                                  <span className="text-rose-600 dark:text-rose-400 font-semibold ml-1">
                                    • Bal: {formatAmount(unclr)}
                                  </span>
                                )}
                              </span>
                            </div>
                          </td>
                        );
                      })()}

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/60 group-hover:border-emerald-300 dark:group-hover:border-emerald-700 transition-colors">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          <span>Active</span>
                        </span>
                      </td>

                      {/* Action Button - Wider High-Contrast CTA Button */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center justify-center gap-2 w-full max-w-[220px] px-4 py-2 rounded-lg text-xs font-bold transition-all duration-150 bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 group-hover:bg-[#1E1C1A] group-hover:text-white group-hover:border-[#1E1C1A] dark:group-hover:bg-white dark:group-hover:text-stone-950 dark:group-hover:border-white shadow-2xs group-hover:shadow-sm">
                          <span>Open {moduleName}</span>
                          <ChevronRight className="h-3.5 w-3.5 stroke-[2.5] group-hover:translate-x-1 transition-transform" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer */}
        {filteredCompanies.length > 0 && (
          <div className="px-4 py-3 border-t border-stone-100 dark:border-stone-800 bg-stone-50/50 dark:bg-[#191F2B]/50 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
            <span>
              Showing <span className="font-semibold text-stone-800 dark:text-stone-200">{filteredCompanies.length}</span> registered companies
            </span>
            <span className="text-[11px] text-stone-400 dark:text-stone-500">
              Click any company row to access its register
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
