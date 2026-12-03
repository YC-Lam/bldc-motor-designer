// materials.js

export const MU0 = 4 * Math.PI * 1e-7;

export const Copper = {
    name: "Copper",

    conductivity: 5.96e7,            // S/m
    resistivity20C: 1.724e-8,        // ohm·m

    density: 8960,                   // kg/m³

    tempCoefficient: 0.00393,        // /°C

    specificHeat: 385                // J/kgK
};

export const Magnets = {

    Ferrite: {
        name: "Ferrite",

        Br: 0.42,
        Hc: 300e3,

        density: 4800,

        maxTemp: 250,

        recoilPermeability: 1.05
    },

    N35: {
        name: "N35",

        Br: 1.17,
        Hc: 868e3,

        density: 7500,

        maxTemp: 80,

        recoilPermeability: 1.05
    },

    N42: {
        name: "N42",

        Br: 1.30,
        Hc: 955e3,

        density: 7500,

        maxTemp: 80,

        recoilPermeability: 1.05
    },

    N48: {
        name: "N48",

        Br: 1.38,
        Hc: 995e3,

        density: 7500,

        maxTemp: 80,

        recoilPermeability: 1.05
    },

    N52: {
        name: "N52",

        Br: 1.45,
        Hc: 1114e3,

        density: 7500,

        maxTemp: 80,

        recoilPermeability: 1.05
    }
};

export const Steels = {

    M19: {
        name: "M19 Electrical Steel",

        density: 7650,

        relativePermeability: 3000,

        saturationFluxDensity: 1.8,

        steinmetz: {
            k: 0.02,
            alpha: 1.5,
            beta: 2.2
        }
    },

    M235_35A: {
        name: "M235-35A",

        density: 7650,

        relativePermeability: 3500,

        saturationFluxDensity: 1.9,

        steinmetz: {
            k: 0.016,
            alpha: 1.45,
            beta: 2.15
        }
    },

    M270_35A: {
        name: "M270-35A",

        density: 7650,

        relativePermeability: 3200,

        saturationFluxDensity: 1.85,

        steinmetz: {
            k: 0.018,
            alpha: 1.48,
            beta: 2.18
        }
    },

    "20JNEX900": {
        name: "20JNEX900",

        density: 7650,

        relativePermeability: 4500,

        saturationFluxDensity: 1.95,

        steinmetz: {
            k: 0.009,
            alpha: 1.40,
            beta: 2.05
        }
    },

    AirCore: {
        name: "Air Core",

        density: 0,

        relativePermeability: 1,

        saturationFluxDensity: Infinity,

        steinmetz: {
            k: 0,
            alpha: 0,
            beta: 0
        }
    }
};

export const WindingConnections = {

    Star: {
        name: "Star",
        phaseVoltageFactor: Math.sqrt(3),
        phaseCurrentFactor: 1
    },

    Delta: {
        name: "Delta",
        phaseVoltageFactor: 1,
        phaseCurrentFactor: Math.sqrt(3)
    }
};

export const CurrentDensityPresets = {

    Conservative: {
        currentDensity: 4
    },

    Continuous: {
        currentDensity: 6
    },

    Performance: {
        currentDensity: 8
    },

    Racing: {
        currentDensity: 12
    }
};

export function getCopperResistivity(temperature = 20) {

    return (
        Copper.resistivity20C *
        (
            1 +
            Copper.tempCoefficient *
            (temperature - 20)
        )
    );
}

export function getMagnet(name) {

    return Magnets[name];
}

export function getSteel(name) {

    return Steels[name];
}