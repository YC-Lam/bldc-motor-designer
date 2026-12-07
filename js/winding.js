// winding.js

import {
    Copper,
    getCopperResistivity
} from "./materials.js";

export class WindingDesign {

    constructor(
        geometry,
        topology,
        magnetic,
        options = {}
    ) {

        this.geometry = geometry;
        this.topology = topology;
        this.magnetic = magnetic;

        this.turns =
            options.turns ?? 10;

        this.connection =
            options.connection ?? "Star";

        this.currentDensity =
            options.currentDensity ?? 6;

        this.wireSizingMode =
            options.wireSizingMode ?? "fill-factor";

        this.wireDiameterMm =
            options.wireDiameter ?? 0.5;

        this.temperature =
            options.temperature ?? 20;

        this.fillFactor =
            options.fillFactor ?? 0.45;

        if (
            !["fill-factor", "wire-diameter"].includes(
                this.wireSizingMode
            )
        ) {
            throw new RangeError("wireSizingMode must be 'fill-factor' or 'wire-diameter'");
        }

        if (
            !Number.isFinite(this.wireDiameterMm) ||
            this.wireDiameterMm <= 0
        ) {
            throw new RangeError("wireDiameter must be a positive finite number");
        }
    }

    /**
     * Turns per tooth
     */
    getTurns() {

        return this.turns;
    }

    setTurns(turns) {

        this.turns =
            Math.max(
                1,
                Math.round(turns)
            );
    }

    /**
     * Winding factor
     */
    getWindingFactor() {
        return this.topology.windingFactor();
    }

    /**
     * Flux linkage
     *
     * λ = NΦ
     */
    fluxLinkage() {

        return (
            this.turns *
            this.magnetic
            .calculateFluxPerPole()
        );
    }

    /**
     * Mean turn length
     *
     * metres
     */
    meanTurnLength() {

        return (
            this.geometry
            .estimateMeanTurnLength()
            /
            1000
        );
    }

    /**
     * Total conductor length
     */
    conductorLength() {

        return (
            this.turns *
            this.turnsPerPhase() *
            this.meanTurnLength()
        );
    }

    turnsPerPhase() {
        const slotsPerPhase =
            this.geometry.slots /
            this.topology.phases;

        return Math.max(
            1,
            Math.ceil(slotsPerPhase)
        );
    }

    /**
     * Minimum copper area
     */
    requiredCopperArea(current) {

        return (
            current /
            this.currentDensity
        );
    }

    /**
     * Available slot copper area
     */
    availableCopperArea() {

        const slotArea =
            this.geometry
            .estimateSlotArea();

        return (
            slotArea *
            this.fillFactor
        );
    }

    /**
     * Per-wire copper area
     */
    maxWireArea() {

        return (
            this.availableCopperArea()
            /
            this.turns
        );
    }

    /**
     * Selected conductor cross-sectional area in mm²
     */
    conductorAreaMm2() {
        if (
            this.wireSizingMode === "wire-diameter"
        ) {
            return (
                Math.PI *
                Math.pow(this.wireDiameterMm / 2, 2)
            );
        }

        return this.maxWireArea();
    }

    /**
     * Recommended wire diameter
     */
    wireDiameter(current) {

        if (
            this.wireSizingMode === "wire-diameter"
        ) {
            return this.wireDiameterMm;
        }

        const area =
            this.requiredCopperArea(
                current
            );

        return (
            2 *
            Math.sqrt(
                area /
                Math.PI
            )
        );
    }

    /**
     * Slot fill factor
     */
    slotFill(current) {

        const conductorArea =
            this.wireSizingMode === "wire-diameter"
                ? this.conductorAreaMm2()
                : this.requiredCopperArea(current);

        return (
            conductorArea *
            this.turns /
            this.geometry.estimateSlotArea()
        );
    }

    /**
     * Phase resistance
     *
     * Ohms
     */
    phaseResistance(
        conductorAreaMm2 = null
    ) {

        const rho =
            getCopperResistivity(
                this.temperature
            );

        let areaMm2 =
            conductorAreaMm2;

        if (
            areaMm2 === null
        ) {

            areaMm2 =
                this.conductorAreaMm2();
        }

        const areaM2 =
            areaMm2 * 1e-6;

        return (
            rho *
            this.conductorLength()
            /
            areaM2
        );
    }

    /**
     * Phase inductance
     */
    phaseInductance() {

        return (
            this.magnetic
            .calculateInductance(
                this.turns *
                this.turnsPerPhase()
            )
        );
    }

    /**
     * Copper volume
     */
    copperVolume(
        conductorAreaMm2 = null
    ) {

        let areaMm2 =
            conductorAreaMm2;

        if (
            areaMm2 === null
        ) {

            areaMm2 =
                this.conductorAreaMm2();
        }

        return (
            areaMm2 *
            1e-6 *
            this.conductorLength()
        );
    }

    /**
     * Copper mass
     */
    copperMass(
        conductorAreaMm2 = null
    ) {

        return (
            this.copperVolume(
                conductorAreaMm2
            ) *
            Copper.density
        );
    }

    /**
     * Copper loss
     */
    copperLoss(
        current,
        conductorAreaMm2 = null
    ) {

        const R =
            this.phaseResistance(
                conductorAreaMm2
            );

        return (
            3 *
            current *
            current *
            R
        );
    }

    /**
     * RMS current density
     */
    currentDensityActual(
        current,
        conductorAreaMm2
    ) {

        return (
            current /
            conductorAreaMm2
        );
    }

    /**
     * Voltage drop
     */
    voltageDrop(
        current,
        conductorAreaMm2 = null
    ) {

        return (
            current *
            this.phaseResistance(
                conductorAreaMm2
            )
        );
    }

    /**
     * Basic thermal estimate
     */
    thermalLoad(
        current,
        conductorAreaMm2 = null
    ) {

        const loss =
            this.copperLoss(
                current,
                conductorAreaMm2
            );

        const mass =
            this.copperMass(
                conductorAreaMm2
            );

        return (
            loss /
            mass
        );
    }

    /**
     * Design validation
     */
    validate(current) {

        const fill =
            this.slotFill(
                current
            );

        const maximumFill =
            this.wireSizingMode === "wire-diameter"
                ? 1
                : this.fillFactor;

        return {

            valid:
                fill <= maximumFill,

            slotFill:
                fill,

            overFilled:
                fill > maximumFill,

            turns:
                this.turns
        };
    }

    /**
     * Summary
     */
    summary(current = 20) {

        return {

            turns:
                this.turns,

            windingFactor:
                this.getWindingFactor(),

            fluxLinkage:
                this.fluxLinkage(),

            meanTurnLength:
                this.meanTurnLength(),

            conductorLength:
                this.conductorLength(),

            maxWireArea:
                this.maxWireArea(),

            wireDiameter:
                this.wireDiameter(current),

            wireSizingMode:
                this.wireSizingMode,

            phaseResistance:
                this.phaseResistance(),

            phaseInductance:
                this.phaseInductance(),

            copperMass:
                this.copperMass(),

            copperLoss:
                this.copperLoss(
                    current
                ),

            slotFill:
                this.slotFill(
                    current
                )
        };
    }
}