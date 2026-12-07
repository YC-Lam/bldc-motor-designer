// performance.js

import { MotorConstants } from "./motorConstants.js";

export class PerformanceModel {

    constructor({
        geometry,
        magnetic,
        winding,
        losses
    }) {

        this.geometry = geometry;
        this.magnetic = magnetic;
        this.winding = winding;
        this.losses = losses;
    }

    /**
     * Actual motor KV from geometry and winding
     */
    calculateKV() {

        const turns =
            this.winding.getTurns();

        const flux =
            this.magnetic.calculateFluxPerPole();

        const kw =
            this.winding.getWindingFactor();

        const polePairs =
            this.geometry.polePairs;

        const ke =
            4.44 *
            (polePairs / (2 * Math.PI)) *
            turns *
            kw *
            flux;

        return (
            60 /
            (
                2 *
                Math.PI *
                ke
            )
        );
    }

    calculateKt() {

        return (
            MotorConstants.kvToKt(
                this.calculateKV()
            )
        );
    }

    calculateKe() {

        return (
            MotorConstants.kvToKe(
                this.calculateKV()
            )
        );
    }

    /**
     * Back-EMF at RPM
     */
    backEMF(rpm) {

        const omega =
            MotorConstants.rpmToRadPerSecond(
                rpm
            );

        return (
            this.calculateKe() *
            omega
        );
    }

    /**
     * Current at voltage and speed
     */
    phaseCurrent(
        voltage,
        rpm,
        resistance
    ) {

        const emf =
            this.backEMF(rpm);

        return (
            Math.max(
                0,
                voltage - emf
            ) / resistance
        );
    }

    /**
     * Electromagnetic torque
     */
    torqueFromCurrent(
        current
    ) {

        return (
            this.calculateKt() *
            current
        );
    }

    /**
     * Speed from applied voltage and current
     */
    speedFromCurrent(
        voltage,
        current,
        resistance
    ) {

        const bemf =
            voltage -
            current *
            resistance;

        if (bemf <= 0)
            return 0;

        return (
            MotorConstants
            .radPerSecondToRPM(
                bemf /
                this.calculateKe()
            )
        );
    }

    /**
     * Mechanical output power
     */
    mechanicalPower(
        torque,
        rpm
    ) {

        return (
            MotorConstants
            .mechanicalPower(
                torque,
                rpm
            )
        );
    }

    /**
     * Stall current
     */
    stallCurrent(
        voltage,
        resistance
    ) {

        return (
            voltage /
            resistance
        );
    }

    /**
     * Stall torque
     */
    stallTorque(
        voltage,
        resistance
    ) {

        return (
            this.calculateKt() *
            this.stallCurrent(
                voltage,
                resistance
            )
        );
    }

    /**
     * No-load speed
     */
    noLoadSpeed(
        voltage
    ) {

        return (
            voltage *
            this.calculateKV()
        );
    }

    /**
     * Solve operating point
     */
    operatingPoint(
        voltage,
        current
    ) {

        const resistance =
            this.winding
            .phaseResistance();

        const rpm =
            this.speedFromCurrent(
                voltage,
                current,
                resistance
            );

        const torque =
            this.torqueFromCurrent(
                current
            );

        const outputPower =
            this.mechanicalPower(
                torque,
                rpm
            );

        const inputPower =
            voltage *
            current;

        const losses =
            this.losses
            .totalMotorLoss(
                rpm,
                current
            );

        const efficiency =
            inputPower > 0
                ? Math.max(
                    0,
                    Math.min(
                        1,
                        outputPower / inputPower
                    )
                )
                : 0;

        return {

            rpm,

            torque,

            outputPower,

            inputPower,

            losses,

            efficiency
        };
    }

    /**
     * Torque-Speed Curve
     */
    torqueSpeedCurve(
        voltage,
        points = 100
    ) {

        const data = [];

        const R =
            this.winding
            .phaseResistance();

        const noLoad =
            this.noLoadSpeed(
                voltage
            );

        const stallTorque =
            this.stallTorque(
                voltage,
                R
            );

        if (
            !Number.isFinite(noLoad) ||
            noLoad <= 0 ||
            !Number.isFinite(points) ||
            points < 1
        ) {
            return data;
        }

        for (
            let i = 0;
            i <= points;
            i++
        ) {

            const speed =
                noLoad *
                i /
                points;

            const torque =
                stallTorque *
                (
                    1 -
                    speed /
                    noLoad
                );

            data.push({

                speed,

                torque
            });
        }

        return data;
    }

    /**
     * Efficiency sweep
     */
    efficiencyCurve(
        voltage,
        maxCurrent = 100,
        points = 100
    ) {

        const curve = [];
        const safePoints =
            Number.isFinite(points) &&
            points > 0
                ? Math.floor(points)
                : 1;
        const safeMaxCurrent =
            Number.isFinite(maxCurrent) &&
            maxCurrent > 0
                ? maxCurrent
                : 0;

        for (
            let i = 1;
            i <= safePoints;
            i++
        ) {

            const current =
                (
                    safeMaxCurrent *
                    i
                ) /
                safePoints;

            const point =
                this.operatingPoint(
                    voltage,
                    current
                );

            curve.push({

                current,

                efficiency:
                    point.efficiency,

                torque:
                    point.torque,

                rpm:
                    point.rpm
            });
        }

        return curve;
    }

    /**
     * Determine peak efficiency point
     */
    peakEfficiency(
        voltage,
        maxCurrent = 100
    ) {

        const curve =
            this.efficiencyCurve(
                voltage,
                maxCurrent,
                200
            );

        let best =
            curve[0];

        for (
            const p of curve
        ) {

            if (
                p.efficiency >
                best.efficiency
            ) {

                best = p;
            }
        }

        return best;
    }

    /**
     * Full report
     */
    summary(
        voltage = 24,
        current = 20
    ) {

        const resistance =
            this.winding
            .phaseResistance();

        return {

            kv:
                this.calculateKV(),

            kt:
                this.calculateKt(),

            ke:
                this.calculateKe(),

            phaseResistance:
                resistance,

            noLoadSpeed:
                this.noLoadSpeed(
                    voltage
                ),

            stallCurrent:
                this.stallCurrent(
                    voltage,
                    resistance
                ),

            stallTorque:
                this.stallTorque(
                    voltage,
                    resistance
                ),

            operatingPoint:
                this.operatingPoint(
                    voltage,
                    current
                ),

            peakEfficiency:
                this.peakEfficiency(
                    voltage
                )
        };
    }
}