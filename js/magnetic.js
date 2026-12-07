// magnetic.js

import {
    MU0
} from "./materials.js";

export class MagneticCircuit {

    constructor(
        geometry,
        magnet,
        steel
    ) {
        this.geometry = geometry;
        this.magnet = magnet;
        this.steel = steel;
    }

    /**
     * Effective airgap flux density
     * Based on simple PM magnetic circuit
     */
    calculateAirgapFluxDensity() {

        const Br = this.magnet.Br;

        const lm =
            this.geometry.magnetThickness / 1000;

        const g =
            this.geometry.airGap / 1000;

        const Bg =
            Br *
            (
                lm /
                (lm + g)
            );

        return Math.min(
            Bg,
            this.steel.saturationFluxDensity
        );
    }

    /**
     * Flux per pole (Wb)
     */
    calculateFluxPerPole(
        poleArcRatio = 0.8
    ) {

        const Bg =
            this.calculateAirgapFluxDensity();

        const area =
            this.geometry.polePitchLength *
            poleArcRatio *
            this.geometry.stackLength *
            1e-6;

        return Bg * area;
    }

    /**
     * Pole area in m²
     */
    calculatePoleArea() {

        const poleArc =
            this.geometry.estimateMagnetArc();

        const stack =
            this.geometry.stackLength;

        return (
            poleArc *
            stack *
            1e-6
        );
    }

    /**
     * Airgap reluctance
     */
    calculateAirgapReluctance() {

        const area =
            this.calculatePoleArea();

        const g =
            this.geometry.airGap / 1000;

        return (
            g /
            (MU0 * area)
        );
    }

    /**
     * Tooth reluctance estimate
     */
    calculateToothReluctance() {

        const mur =
            this.steel.relativePermeability;

        const toothWidth =
            this.geometry.estimateToothWidth() /
            1000;

        const stack =
            this.geometry.stackLength /
            1000;

        const area =
            toothWidth *
            stack;

        const pathLength =
            (
                this.geometry.statorOD -
                this.geometry.statorID
            ) / 4000;

        return (
            pathLength /
            (
                MU0 *
                mur *
                area
            )
        );
    }

    /**
     * Back iron reluctance estimate
     */
    calculateBackIronReluctance() {

        const mur =
            this.steel.relativePermeability;

        const area =
            this.calculatePoleArea();

        const length =
            (
                Math.PI *
                this.geometry.meanAirgapRadius
            ) /
            this.geometry.poles /
            1000;

        return (
            length /
            (
                MU0 *
                mur *
                area
            )
        );
    }

    /**
     * Total magnetic reluctance
     */
    calculateTotalReluctance() {

        return (
            this.calculateAirgapReluctance() +
            this.calculateToothReluctance() +
            this.calculateBackIronReluctance()
        );
    }

    /**
     * Phase inductance
     *
     * L = N² / Reluctance
     */
    calculateInductance(turns) {

        const reluctance =
            this.calculateTotalReluctance();

        return (
            turns * turns
        ) / reluctance;
    }

    /**
     * Magnetic flux linkage
     *
     * λ = NΦ
     */
    calculateFluxLinkage(turns) {

        return (
            turns *
            this.calculateFluxPerPole()
        );
    }

    /**
     * Saturation check
     */
    calculateToothFluxDensity() {

        const flux =
            this.calculateFluxPerPole();

        const toothArea =
            (
                this.geometry.estimateToothWidth() *
                this.geometry.stackLength
            ) * 1e-6;

        return (
            flux /
            toothArea
        );
    }

    getSaturationMargin() {

        const Btooth =
            this.calculateToothFluxDensity();

        return (
            this.steel
            .saturationFluxDensity /
            Btooth
        );
    }

    /**
     * Electrical frequency
     */
    calculateElectricalFrequency(
        rpm
    ) {

        return (
            rpm *
            this.geometry.polePairs /
            60
        );
    }

    /**
     * Fundamental phase RMS EMF
     *
     * E = 4.44 f N kw Φ
     */
    calculatePhaseEMF(
        rpm,
        turns,
        windingFactor = 0.95
    ) {

        const f =
            this.calculateElectricalFrequency(
                rpm
            );

        const flux =
            this.calculateFluxPerPole();

        return (
            4.44 *
            f *
            turns *
            windingFactor *
            flux
        );
    }

    /**
     * Summary object
     */
    summary(turns = 10) {

        return {

            airgapFluxDensity: this.calculateAirgapFluxDensity(),

            fluxPerPole: this.calculateFluxPerPole(),

            totalReluctance: this.calculateTotalReluctance(),

            inductance: this.calculateInductance(
                turns
            ),

            fluxLinkage: this.calculateFluxLinkage(
                turns
            ),

            toothFluxDensity: this.calculateToothFluxDensity(),

            saturationMargin: this.getSaturationMargin()
        };
    }
}