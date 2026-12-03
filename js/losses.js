// losses.js

import { MotorConstants } from "./motorConstants.js";

export class LossModel {

    constructor(
        geometry,
        magnetic,
        winding,
        steel
    ) {
        this.geometry = geometry;
        this.magnetic = magnetic;
        this.winding = winding;
        this.steel = steel;
    }

    /**
     * Three-phase copper loss
     *
     * Pc = 3 I²R
     */
    copperLoss(
        current
    ) {

        const R =
            this.winding.phaseResistance(
                current
            );

        return (
            3 *
            current *
            current *
            R
        );
    }

    /**
     * Core loss
     *
     * Steinmetz:
     * P = m k f^a B^b
     */
    coreLoss(
        rpm
    ) {

        const B =
            this.magnetic
            .calculateToothFluxDensity();

        const f =
            this.magnetic
            .calculateElectricalFrequency(
                rpm
            );

        const s =
            this.steel.steinmetz;

        const mass =
            this.estimateCoreMass();

        return (
            mass *
            s.k *
            Math.pow(f, s.alpha) *
            Math.pow(B, s.beta)
        );
    }

    /**
     * Rotor windage loss
     *
     * Approximately:
     * P ∝ r⁴ ω³
     */
    windageLoss(
        rpm
    ) {

        const r =
            this.geometry.meanAirgapRadius /
            1000;

        const omega =
            MotorConstants
            .rpmToRadPerSecond(
                rpm
            );

        const Cd =
            0.015;

        return (
            Cd *
            Math.pow(r, 4) *
            Math.pow(omega, 3)
        );
    }

    /**
     * Bearing/friction loss
     *
     * First-order estimate.
     */
    bearingLoss(
        rpm
    ) {

        return (
            0.00008 *
            rpm
        );
    }

    /**
     * Eddy losses in magnets
     *
     * Approximate.
     */
    magnetEddyLoss(
        rpm
    ) {

        const B =
            this.magnetic
            .calculateAirgapFluxDensity();

        const f =
            this.magnetic
            .calculateElectricalFrequency(
                rpm
            );

        const volume =
            this.estimateMagnetVolume();

        return (
            0.02 *
            volume *
            B *
            B *
            f *
            f
        );
    }

    /**
     * MOSFET conduction loss
     */
    escConductionLoss(
        current,
        mosfetRdsOn = 0.005
    ) {

        return (
            3 *
            current *
            current *
            mosfetRdsOn
        );
    }

    /**
     * Total motor loss
     */
    totalMotorLoss(
        rpm,
        current
    ) {

        return (
            this.copperLoss(
                current
            ) +

            this.coreLoss(
                rpm
            ) +

            this.windageLoss(
                rpm
            ) +

            this.bearingLoss(
                rpm
            ) +

            this.magnetEddyLoss(
                rpm
            )
        );
    }

    /**
     * Total system loss
     *
     * Motor + ESC
     */
    totalSystemLoss(
        rpm,
        current,
        mosfetRdsOn = 0.005
    ) {

        return (
            this.totalMotorLoss(
                rpm,
                current
            ) +

            this.escConductionLoss(
                current,
                mosfetRdsOn
            )
        );
    }

    /**
     * Core mass estimation
     *
     * kg
     */
    estimateCoreMass() {

        const volume =
            this.geometry.activeVolume *
            1e-9;

        return (
            volume *
            this.steel.density
        );
    }

    /**
     * Magnet volume
     *
     * m³
     */
    estimateMagnetVolume() {

        const circumference =
            2 *
            Math.PI *
            this.geometry.meanAirgapRadius;

        const arcCoverage =
            0.8;

        const arcLength =
            circumference *
            arcCoverage;

        const thickness =
            this.geometry.magnetThickness;

        const stack =
            this.geometry.stackLength;

        return (
            arcLength *
            thickness *
            stack *
            1e-9
        );
    }

    /**
     * Mechanical output power
     */
    outputPower(
        torque,
        rpm
    ) {

        return MotorConstants
            .mechanicalPower(
                torque,
                rpm
            );
    }

    /**
     * Electrical input power
     */
    inputPower(
        voltage,
        current
    ) {

        return (
            voltage *
            current
        );
    }

    /**
     * Motor efficiency
     */
    motorEfficiency(
        torque,
        rpm,
        current
    ) {

        const pout =
            this.outputPower(
                torque,
                rpm
            );

        const losses =
            this.totalMotorLoss(
                rpm,
                current
            );

        if (
            pout + losses <= 0
        ) {
            return 0;
        }

        return (
            pout /
            (pout + losses)
        );
    }

    /**
     * System efficiency
     */
    systemEfficiency(
        voltage,
        current,
        torque,
        rpm
    ) {

        const pin =
            this.inputPower(
                voltage,
                current
            );

        const pout =
            this.outputPower(
                torque,
                rpm
            );

        if (
            pin <= 0
        ) {
            return 0;
        }

        return (
            pout / pin
        );
    }

    /**
     * Loss breakdown
     */
    breakdown(
        rpm,
        current
    ) {

        const copper =
            this.copperLoss(
                current
            );

        const core =
            this.coreLoss(
                rpm
            );

        const windage =
            this.windageLoss(
                rpm
            );

        const bearing =
            this.bearingLoss(
                rpm
            );

        const magnet =
            this.magnetEddyLoss(
                rpm
            );

        return {

            copper,
            core,
            windage,
            bearing,
            magnet,

            total:
                copper +
                core +
                windage +
                bearing +
                magnet
        };
    }
}