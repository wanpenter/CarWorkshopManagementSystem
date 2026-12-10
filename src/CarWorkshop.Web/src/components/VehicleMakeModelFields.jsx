import { useState } from "react";
import { getVehicleMake, getVehicleModels, vehicleMakes } from "../vehicleCatalogue.js";
import { SelectField, TextField } from "./Shared.jsx";

const otherModel = "__other_model__";

export default function VehicleMakeModelFields({ makeId, modelId, make, model, errors, onChange }) {
  const [manualModel, setManualModel] = useState(false);
  const catalogueMake = getVehicleMake(make);
  const models = getVehicleModels(catalogueMake);
  const listedModel = models.find((option) => option.toLowerCase() === model.toLowerCase());
  const showManualModel = Boolean(make) && (manualModel || Boolean(model && !listedModel) || !catalogueMake);

  function changeMake(_, nextMake) {
    setManualModel(false);
    onChange("make", nextMake);
  }

  function changeModel(_, nextModel) {
    const needsManualEntry = nextModel === otherModel;
    setManualModel(needsManualEntry);
    onChange("model", needsManualEntry ? "" : nextModel);
  }

  return (
    <>
      <SelectField id={makeId} label="Make" value={catalogueMake ?? make} error={errors.make} onChange={changeMake}>
        <option value="" disabled>Select a make</option>
        {make && !catalogueMake && <option value={make}>{make}</option>}
        {vehicleMakes.map((option) => <option key={option}>{option}</option>)}
      </SelectField>
      <div className="min-w-0">
        {(!make || catalogueMake) && (
          <SelectField
            id={modelId}
            label="Model"
            value={showManualModel ? otherModel : listedModel ?? ""}
            error={showManualModel ? undefined : errors.model}
            disabled={!make}
            onChange={changeModel}
          >
            <option value="" disabled>{make ? "Select a model" : "Select a make first"}</option>
            {models.map((option) => <option key={option}>{option}</option>)}
            <option value={otherModel}>Other model</option>
          </SelectField>
        )}
        {showManualModel && (
          <TextField
            id={catalogueMake ? `${modelId}Other` : modelId}
            label={catalogueMake ? "Enter model name" : "Model"}
            value={model}
            maxLength={100}
            error={errors.model}
            onChange={(_, value) => {
              setManualModel(true);
              onChange("model", value);
            }}
          />
        )}
      </div>
    </>
  );
}
