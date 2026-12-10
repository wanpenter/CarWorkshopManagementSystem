const modelsByMake = {
  Audi: ["A1", "A3", "A4", "A5", "A6", "A7", "A8", "Q2", "Q3", "Q4 e-tron", "Q5", "Q7", "Q8", "Q8 e-tron", "R8", "TT", "e-tron GT"],
  BMW: ["1 Series", "2 Series", "3 Series", "4 Series", "5 Series", "6 Series", "7 Series", "8 Series", "M2", "M3", "M4", "M5", "X1", "X2", "X3", "X4", "X5", "X6", "X7", "XM", "Z4", "i3", "i4", "i5", "i7", "i8", "iX", "iX1", "iX2", "iX3"],
  "Citroën": ["Berlingo", "C3", "C4", "C4 Picasso", "C5", "C5 Aircross", "Grand C4 Picasso"],
  Jaguar: ["E-PACE", "F-PACE", "F-TYPE", "I-PACE", "S-TYPE", "X-TYPE", "XE", "XF", "XJ", "XK"],
  "Land Rover": ["Defender", "Discovery", "Discovery Sport", "Freelander", "Range Rover", "Range Rover Evoque", "Range Rover Sport", "Range Rover Velar"],
  "Mercedes-Benz": ["A-Class", "B-Class", "C-Class", "CLA", "CLK", "CLS", "E-Class", "EQA", "EQB", "EQC", "EQE", "EQS", "G-Class", "GL-Class", "GLA", "GLB", "GLC", "GLE", "GLK", "GLS", "M-Class", "S-Class", "SL", "SLC", "SLK", "V-Class"],
  MINI: ["Aceman", "Clubman", "Convertible", "Cooper", "Countryman", "Paceman"],
  Peugeot: ["2008", "206", "207", "208", "3008", "307", "308", "408", "5008", "508", "RCZ"],
  Porsche: ["718 Boxster", "718 Cayman", "911", "Boxster", "Cayenne", "Cayman", "Macan", "Panamera", "Taycan"],
  Renault: ["Captur", "Clio", "Fluence", "Kangoo", "Koleos", "Mégane", "Zoe"],
  Volkswagen: ["Arteon", "Beetle", "Golf", "Golf GTI", "Golf R", "Jetta", "Passat", "Polo", "Scirocco", "Tiguan", "Touareg", "Vento"],
  Volvo: ["C30", "C40", "EC40", "EX30", "EX40", "EX90", "S40", "S60", "S80", "S90", "V40", "V50", "V60", "V90", "XC40", "XC60", "XC90"]
};

const vehicleNameOrder = new Intl.Collator("en-MY", { numeric: true });

export const vehicleMakes = Object.keys(modelsByMake).sort(vehicleNameOrder.compare);

export function getVehicleMake(value) {
  const makeKey = value.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  return vehicleMakes.find((make) => make.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "") === makeKey);
}

export function getVehicleModels(make) {
  return Object.hasOwn(modelsByMake, make) ? modelsByMake[make].toSorted(vehicleNameOrder.compare) : [];
}
