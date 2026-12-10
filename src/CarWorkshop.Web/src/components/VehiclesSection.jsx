import { useEffect, useMemo, useRef, useState } from "react";
import { getProblemFieldErrors, validateVehicle } from "../api.js";
import { VehicleServiceHistory } from "./ServiceRecord.jsx";
import VehicleMakeModelFields from "./VehicleMakeModelFields.jsx";
import {
  FormError,
  MobileDatum,
  PaginationBar,
  ResultsBar,
  SelectField,
  StatePanel,
  TableCell,
  TableHead,
  TextField
} from "./Shared.jsx";

const PAGE_SIZE = 10;

const blankVehicle = {
  customerId: "",
  registrationNumber: "",
  make: "",
  model: "",
  year: "",
  mileage: "0",
  isActive: true
};

export default function VehiclesSection({
  active,
  status,
  errorMessage,
  customers,
  vehicles,
  appointments,
  ownerFilter,
  busy,
  onOwnerFilterChange,
  onOpenSettings,
  onRetry,
  onSave,
  onDelete,
  onAddCustomer,
  onOpenReceipt
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [historyId, setHistoryId] = useState(null);
  const [form, setForm] = useState(blankVehicle);
  const [errors, setErrors] = useState({});
  const editorPanelRef = useRef(null);
  const registrationRef = useRef(null);
  const editorTitleRef = useRef(null);
  const maxYear = new Date().getUTCFullYear() + 1;

  const visibleVehicles = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return vehicles.filter((vehicle) => {
      if (ownerFilter && Number(vehicle.customerId) !== Number(ownerFilter)) return false;
      if (!query) return true;
      return `${vehicle.registrationNumber ?? ""} ${vehicle.make ?? ""} ${vehicle.model ?? ""} ${vehicle.customerName ?? ""}`
        .toLocaleLowerCase()
        .includes(query);
    });
  }, [vehicles, search, ownerFilter]);

  const totalPages = Math.max(1, Math.ceil(visibleVehicles.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedVehicles = useMemo(
    () => visibleVehicles.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [safePage, visibleVehicles]
  );

  useEffect(() => {
    setPage(1);
  }, [search, ownerFilter]);

  useEffect(() => {
    if (selectedId !== null && !vehicles.some((vehicle) => Number(vehicle.id) === selectedId)) {
      setSelectedId(null);
      setForm((current) => ({ ...blankVehicle, customerId: current.customerId }));
      setErrors({});
    }
  }, [vehicles, selectedId]);

  useEffect(() => {
    if (historyId !== null && !vehicles.some((vehicle) => Number(vehicle.id) === historyId)) setHistoryId(null);
  }, [vehicles, historyId]);

  const historyVehicle = historyId === null ? null : vehicles.find((vehicle) => Number(vehicle.id) === historyId) ?? null;

  useEffect(() => {
    if (customers.length === 0) {
      setForm((current) => ({ ...current, customerId: "" }));
      return;
    }
    setForm((current) => {
      const ownerExists = customers.some((customer) => Number(customer.id) === Number(current.customerId));
      return ownerExists ? current : { ...current, customerId: String(customers[0].id) };
    });
  }, [customers]);

  function updateField(field, value) {
    const changes = field === "make" ? { make: value, model: "" } : { [field]: value };
    setForm((current) => ({ ...current, ...changes }));
    setErrors((current) => ({ ...current, [field]: undefined, ...(field === "make" && { model: undefined }), form: undefined }));
  }

  function resetEditor({ focus = false } = {}) {
    const preferredOwner = ownerFilter && customers.some((customer) => Number(customer.id) === Number(ownerFilter))
      ? ownerFilter
      : customers[0]?.id ?? "";
    setSelectedId(null);
    setHistoryId(null);
    setForm({ ...blankVehicle, customerId: String(preferredOwner) });
    setErrors({});
    if (focus) window.requestAnimationFrame(() => registrationRef.current?.focus());
  }

  function showHistory(vehicle) {
    if (busy) return;
    resetEditor();
    setHistoryId(Number(vehicle.id));
    editorPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    window.requestAnimationFrame(() => editorTitleRef.current?.focus({ preventScroll: true }));
  }

  function beginEdit(vehicle) {
    if (busy) return;
    setHistoryId(null);
    setSelectedId(Number(vehicle.id));
    setForm({
      customerId: String(vehicle.customerId ?? ""),
      registrationNumber: String(vehicle.registrationNumber ?? ""),
      make: String(vehicle.make ?? ""),
      model: String(vehicle.model ?? ""),
      year: vehicle.year == null ? "" : String(vehicle.year),
      mileage: String(vehicle.mileage ?? 0),
      isActive: vehicle.isActive !== false
    });
    setErrors({});
    editorPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    window.requestAnimationFrame(() => editorTitleRef.current?.focus({ preventScroll: true }));
  }

  async function submitVehicle(event) {
    event.preventDefault();
    if (busy || status !== "ready" || customers.length === 0) return;
    const validation = validateVehicle(form);
    setForm({
      ...validation.values,
      customerId: String(validation.values.customerId || ""),
      year: validation.values.year == null ? "" : String(validation.values.year),
      mileage: String(Number.isFinite(validation.values.mileage) ? validation.values.mileage : form.mileage)
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      window.requestAnimationFrame(() => registrationRef.current?.focus());
      return;
    }

    setErrors({});
    try {
      await onSave(selectedId, validation.values);
      resetEditor();
    } catch (error) {
      const fieldErrors = getProblemFieldErrors(error);
      setErrors(Object.keys(fieldErrors).length ? fieldErrors : { form: error.message });
    }
  }

  return (
    <section hidden={!active} aria-labelledby="vehicles-title">
      <div className="workspace-grid">
        <div className="records-panel">
          <div className="records-heading">
            <div>
              <h1 id="vehicles-title" className="page-title" tabIndex={-1}>Vehicles</h1>
              <p className="mt-3 max-w-[65ch] text-ink-soft">Register each vehicle to an owner and keep mileage and active status current.</p>
            </div>
            <button className="button button-secondary shrink-0 max-[500px]:w-full" type="button" disabled={busy || status !== "ready"} onClick={() => void onRetry()}>
              {status === "loading" ? "Reloading..." : "Reload records"}
            </button>
          </div>

          <div className="filter-row filter-row-wide">
            <div>
              <label className="mb-2 block font-bold" htmlFor="vehicle-search">Search vehicles</label>
              <input id="vehicle-search" className="control-input" type="search" placeholder="Registration, make, model, or owner" autoComplete="off" value={search} disabled={status !== "ready"} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <div>
              <label className="mb-2 block font-bold" htmlFor="owner-filter">Filter by owner</label>
              <select id="owner-filter" className="control-input" value={ownerFilter} disabled={status !== "ready"} onChange={(event) => onOwnerFilterChange(event.target.value)}>
                <option value="">All customers</option>
                {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.fullName}</option>)}
              </select>
            </div>
          </div>

          {status === "ready" && vehicles.length > 0 && (
            <ResultsBar
              visibleCount={visibleVehicles.length}
              totalCount={vehicles.length}
              noun="vehicle"
              hasFilters={Boolean(search || ownerFilter)}
              onClearFilters={() => { setSearch(""); onOwnerFilterChange(""); }}
            />
          )}

          <VehicleRecords
            status={status}
            errorMessage={errorMessage}
            customers={customers}
            vehicles={vehicles}
            visibleVehicles={paginatedVehicles}
            totalVisibleCount={visibleVehicles.length}
            page={safePage}
            totalPages={totalPages}
            onPageChange={setPage}
            ownerFilter={ownerFilter}
            selectedId={selectedId}
            historyId={historyId}
            busy={busy}
            onOpenSettings={onOpenSettings}
            onRetry={onRetry}
            onAdd={() => resetEditor({ focus: true })}
            onAddCustomer={onAddCustomer}
            onClearFilters={() => { setSearch(""); onOwnerFilterChange(""); }}
            onEdit={beginEdit}
            onHistory={showHistory}
            onDelete={onDelete}
          />
        </div>

        <aside ref={editorPanelRef} className="editor-panel" aria-labelledby="vehicle-editor-title">
          {customers.length === 0 && status === "ready" ? (
            <StatePanel title="Add a customer first" body="Every vehicle needs an owner. Create a customer, then return here to register the vehicle.">
              <button className="button button-primary" type="button" onClick={onAddCustomer}>Go to customers</button>
            </StatePanel>
          ) : historyVehicle ? (
            <>
              <div className="mb-7">
                <h2 ref={editorTitleRef} id="vehicle-editor-title" tabIndex={-1} className="editor-title">{historyVehicle.registrationNumber}</h2>
                <p className="mt-2 max-w-[65ch] text-ink-soft">{historyVehicle.make} {historyVehicle.model} · {historyVehicle.customerName}</p>
              </div>
              <VehicleServiceHistory appointments={appointments} vehicleId={historyId} onOpenReceipt={onOpenReceipt} />
              <div className="form-actions">
                <button className="button button-primary" type="button" disabled={busy} onClick={() => beginEdit(historyVehicle)}>Edit vehicle</button>
                <button className="button button-quiet" type="button" onClick={() => resetEditor()}>Close history</button>
              </div>
            </>
          ) : (
            <>
              <div className="mb-7">
                <h2 ref={editorTitleRef} id="vehicle-editor-title" tabIndex={-1} className="editor-title">{selectedId === null ? "Register a vehicle" : "Edit vehicle"}</h2>
                <p className="mt-2 max-w-[65ch] text-ink-soft">{selectedId === null ? "Link the vehicle to its customer record." : "Update ownership or vehicle details."}</p>
              </div>
              <form onSubmit={submitVehicle} noValidate>
                <fieldset disabled={status !== "ready" || busy} className="m-0 min-w-0 border-0 p-0">
                  <SelectField id="customerId" label="Owner" value={form.customerId} error={errors.customerId} onChange={updateField}>
                    <option value="">Choose a customer</option>
                    {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.fullName}</option>)}
                  </SelectField>
                  <TextField ref={registrationRef} id="registrationNumber" label="Registration number" value={form.registrationNumber} maxLength={30} help="Spaces and hyphens are removed when saved" error={errors.registrationNumber} onChange={updateField} />
                  <div className="grid grid-cols-2 gap-x-4 max-[500px]:grid-cols-1">
                    <VehicleMakeModelFields key={selectedId} makeId="make" modelId="model" make={form.make} model={form.model} errors={errors} onChange={updateField} />
                    <TextField id="year" label="Year (optional)" value={form.year} type="number" min="1900" max={maxYear} inputMode="numeric" help={`1900 to ${maxYear}`} error={errors.year} onChange={updateField} />
                    <TextField id="mileage" label="Mileage" value={form.mileage} type="number" min="0" inputMode="numeric" help="Whole number, 0 or more" error={errors.mileage} onChange={updateField} />
                  </div>
                  <label className="mb-5 flex min-h-11 cursor-pointer items-center gap-3 rounded-sm border border-paper-line bg-paper px-3 py-2.5 font-bold">
                    <input className="size-5 accent-rust" type="checkbox" checked={form.isActive} onChange={(event) => updateField("isActive", event.target.checked)} />
                    Active vehicle
                  </label>
                  <FormError message={errors.form} />
                  <div className="form-actions">
                    <button className="button button-primary" type="submit">{busy ? "Saving..." : selectedId === null ? "Register vehicle" : "Save changes"}</button>
                    {selectedId !== null && <button className="button button-quiet" type="button" onClick={() => resetEditor()}>Cancel edit</button>}
                  </div>
                </fieldset>
              </form>
              {status !== "ready" && <p className="mt-6 border-t border-paper-line pt-4 text-ink-soft">The editor unlocks after the API connects successfully.</p>}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}

function VehicleRecords(props) {
  const { status, errorMessage, customers, vehicles, visibleVehicles, totalVisibleCount, page, totalPages, onPageChange, ownerFilter, selectedId, historyId, busy, onOpenSettings, onRetry, onAdd, onAddCustomer, onClearFilters, onEdit, onHistory, onDelete } = props;
  const isHighlighted = (vehicle) => Number(vehicle.id) === selectedId || Number(vehicle.id) === historyId;
  if (status === "disconnected") {
    return <StatePanel title="Connect your workshop API" body="Add the backend address to load customer and vehicle records."><button className="button button-primary" type="button" onClick={onOpenSettings}>Set API address</button></StatePanel>;
  }
  if (status === "loading") return <StatePanel loading title="Loading workshop records" body="Waiting for customers and vehicles from the C# API." />;
  if (status === "error") {
    return <StatePanel error title="The API could not be reached" body={errorMessage || "Check the API address and confirm the backend is running."}><button className="button button-primary" type="button" onClick={() => void onRetry()}>Try connection again</button><button className="button button-quiet" type="button" onClick={onOpenSettings}>Check API settings</button></StatePanel>;
  }
  if (customers.length === 0) {
    return <StatePanel title="A vehicle needs an owner" body="Add a customer before registering the first vehicle."><button className="button button-primary" type="button" onClick={onAddCustomer}>Add first customer</button></StatePanel>;
  }
  if (vehicles.length === 0) {
    return <StatePanel title="No vehicles registered yet" body="Register the first vehicle and choose its owner."><button className="button button-primary" type="button" onClick={onAdd}>Register first vehicle</button></StatePanel>;
  }
  if (totalVisibleCount === 0) {
    return <StatePanel compact title={ownerFilter ? "No vehicles for this view" : "No matching vehicles"} body="Clear the search and owner filter to see all vehicle records."><button className="button button-quiet" type="button" onClick={onClearFilters}>Clear filters</button></StatePanel>;
  }

  return (
    <>
      <div className="hidden overflow-x-auto border-b border-line-strong desk:block">
        <table className="w-full border-collapse tabular-nums">
          <thead><tr><TableHead>Vehicle</TableHead><TableHead>Owner</TableHead><TableHead>Mileage</TableHead><TableHead>Status</TableHead><TableHead className="text-right"><span className="sr-only">Actions</span></TableHead></tr></thead>
          <tbody>
            {visibleVehicles.map((vehicle) => (
              <tr key={vehicle.id} className={isHighlighted(vehicle) ? "bg-selected" : "transition-colors hover:bg-selected"}>
                <TableCell>
                  <strong className="block tracking-[0.03em]">{vehicle.registrationNumber}</strong>
                  <span className="mt-0.5 block text-xs text-ink-soft">{vehicle.make} {vehicle.model}{vehicle.year ? ` · ${vehicle.year}` : ""}</span>
                </TableCell>
                <TableCell>{vehicle.customerName}</TableCell>
                <TableCell className="whitespace-nowrap">{Number(vehicle.mileage ?? 0).toLocaleString("en-MY")} km</TableCell>
                <TableCell><span className={`status-text ${vehicle.isActive === false ? "pill-muted" : "pill-success"}`}>{vehicle.isActive === false ? "Inactive" : "Active"}</span></TableCell>
                <TableCell className="whitespace-nowrap"><VehicleActions vehicle={vehicle} busy={busy} onEdit={onEdit} onHistory={onHistory} onDelete={onDelete} /></TableCell>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 desk:hidden">
        {visibleVehicles.map((vehicle) => (
          <article key={vehicle.id} className={`record-card ${isHighlighted(vehicle) ? "border-line-strong bg-selected" : "border-paper-line bg-paper-raised"}`}>
            <MobileDatum label="Registration"><strong>{vehicle.registrationNumber}</strong></MobileDatum>
            <MobileDatum label="Vehicle">{vehicle.make} {vehicle.model}</MobileDatum>
            <MobileDatum label="Owner">{vehicle.customerName}</MobileDatum>
            <MobileDatum label="Year">{vehicle.year ?? "Not provided"}</MobileDatum>
            <MobileDatum label="Mileage">{Number(vehicle.mileage ?? 0).toLocaleString("en-MY")} km</MobileDatum>
            <MobileDatum label="Status"><span className={`status-text ${vehicle.isActive === false ? "pill-muted" : "pill-success"}`}>{vehicle.isActive === false ? "Inactive" : "Active"}</span></MobileDatum>
            <div className="mt-2 border-t border-paper-line pt-2"><VehicleActions vehicle={vehicle} busy={busy} onEdit={onEdit} onHistory={onHistory} onDelete={onDelete} /></div>
          </article>
        ))}
      </div>
      <PaginationBar page={page} totalPages={totalPages} totalCount={totalVisibleCount} pageSize={PAGE_SIZE} onPageChange={onPageChange} />
    </>
  );
}

function VehicleActions({ vehicle, busy, onEdit, onHistory, onDelete }) {
  return (
    <div className="flex flex-wrap justify-end gap-2 max-desk:justify-start">
      <button className="row-action" type="button" disabled={busy} onClick={() => onHistory(vehicle)} aria-label={`Service history for ${vehicle.registrationNumber}`}>History</button>
      <button className="row-action" type="button" disabled={busy} onClick={() => onEdit(vehicle)} aria-label={`Edit ${vehicle.registrationNumber}`}>Edit</button>
      <button className="row-action text-danger" type="button" disabled={busy} onClick={(event) => onDelete("vehicle", vehicle, event.currentTarget)} aria-label={`Delete ${vehicle.registrationNumber}`}>Delete</button>
    </div>
  );
}
