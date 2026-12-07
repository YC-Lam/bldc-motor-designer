// motor.js

import { MotorGeometry } from "./geometry.js";
import { MagneticCircuit } from "./magnetic.js";
import { WindingDesign } from "./winding.js";
import { PerformanceModel } from "./performance.js";
import { LossModel } from "./losses.js";
import { MotorSolver } from "./solver.js";
import { MotorTopology } from "./topology.js";

export class Motor {

    constructor(config) {

        this.config = structuredClone(config);

        this.build();
    }

    build() {

        this.geometry =
            new MotorGeometry(
                this.config.geometry
            );
        this.topology =
            new MotorTopology({
                slots:
                    this.geometry.slots,

                poles:
                    this.geometry.poles
            });

        this.magnetic =
            new MagneticCircuit(
                this.geometry,
                this.config.magnet,
                this.config.steel
            );

        this.winding =
            new WindingDesign(
                this.geometry,
                this.topology,
                this.magnetic,
                this.config.winding
            );

        this.losses =
            new LossModel(
                this.geometry,
                this.magnetic,
                this.winding,
                this.config.steel
            );

        this.performance =
            new PerformanceModel({

                geometry:
                    this.geometry,

                magnetic:
                    this.magnetic,

                winding:
                    this.winding,

                losses:
                    this.losses
            });

        this.solver =
            new MotorSolver({

                geometry:
                    this.geometry,

                magnetic:
                    this.magnetic,

                createWinding:
                    (
                        turns
                    ) =>
                        new WindingDesign(
                            this.geometry,
                            this.topology,
                            this.magnetic,
                            {
                                ...this.config
                                .winding,

                                turns
                            }
                        ),

                createPerformance:
                    (
                        winding
                    ) => {

                        const losses =
                            new LossModel(
                                this.geometry,
                                this.magnetic,
                                winding,
                                this.config.steel
                            );

                        return new PerformanceModel({

                            geometry:
                                this.geometry,

                            magnetic:
                                this.magnetic,

                            winding,

                            losses
                        });
                    }
            });
    }

    /**
     * Update configuration
     */
    update(config) {

        this.config = structuredClone({
            geometry: {
                ...this.config.geometry,
                ...(config.geometry ?? {})
            },
            magnet: config.magnet ?? this.config.magnet,
            steel: config.steel ?? this.config.steel,
            winding: {
                ...this.config.winding,
                ...(config.winding ?? {})
            }
        });

        this.build();
    }

    /**
     * Set winding turns
     */
    setTurns(turns) {

        this.winding.setTurns(
            turns
        );
    }

    /**
     * Get current turns
     */
    getTurns() {

        return (
            this.winding.getTurns()
        );
    }

    /**
     * Basic motor constants
     */
    getConstants() {

        return {

            kv:
                this.performance
                .calculateKV(),

            kt:
                this.performance
                .calculateKt(),

            ke:
                this.performance
                .calculateKe()
        };
    }

    /**
     * Geometry report
     */
    getGeometry() {

        return (
            this.geometry
            .summary()
        );
    }

    /**
     * Magnetic report
     */
    getMagnetics() {

        return (
            this.magnetic
            .summary(
                this.getTurns()
            )
        );
    }

    /**
     * Winding report
     */
    getWinding(
        current = 20
    ) {

        return (
            this.winding
            .summary(
                current
            )
        );
    }

    /**
     * Loss report
     */
    getLosses(
        rpm,
        current
    ) {

        return (
            this.losses
            .breakdown(
                rpm,
                current
            )
        );
    }

    /**
     * Operating point
     */
    operatingPoint(
        voltage,
        current
    ) {

        return (
            this.performance
            .operatingPoint(
                voltage,
                current
            )
        );
    }

    /**
     * Generate torque-speed curve
     */
    torqueSpeedCurve(
        voltage,
        points = 100
    ) {

        return (
            this.performance
            .torqueSpeedCurve(
                voltage,
                points
            )
        );
    }

    /**
     * Generate efficiency curve
     */
    efficiencyCurve(
        voltage,
        maxCurrent = 100,
        points = 100
    ) {

        return (
            this.performance
            .efficiencyCurve(
                voltage,
                maxCurrent,
                points
            )
        );
    }

    /**
     * Auto-size turns
     */
    solveKV(
        targetKV,
        minTurns = 1,
        maxTurns = 100
    ) {

        const result =
            this.solver
            .findTurnsForKV(
                targetKV,
                minTurns,
                maxTurns
            );

        this.setTurns(
            result.turns
        );

        return result;
    }

    /**
     * Efficiency optimisation
     */
    optimiseEfficiency(
        voltage,
        current
    ) {

        return (
            this.solver
            .optimizeEfficiency({

                voltage,

                current
            })
        );
    }

    /**
     * Maximum power optimisation
     */
    optimisePower(
        voltage,
        current
    ) {

        return (
            this.solver
            .optimizePower({

                voltage,

                current
            })
        );
    }

    /**
     * Maximum torque density
     */
    optimiseTorqueDensity(
        voltage,
        current
    ) {

        return (
            this.solver
            .optimizeTorqueDensity({

                voltage,

                current
            })
        );
    }

    /**
     * Full optimisation
     */
    optimiseMotor({
        targetKV,
        voltage,
        current
    }) {

        return (
            this.solver
            .optimizeMotor({

                targetKV,

                voltage,

                current
            })
        );
    }

    /**
     * Complete design report
     */
    report({
        voltage = 24,
        current = 20
    } = {}) {

        const perf =
            this.operatingPoint(
                voltage,
                current
            );

        return {

            geometry:
                this.getGeometry(),

            magnetic:
                this.getMagnetics(),

            winding:
                this.getWinding(
                    current
                ),

            constants:
                this.getConstants(),

            losses:
                this.getLosses(
                    perf.rpm,
                    current
                ),

            operatingPoint:
                perf
        };
    }

    /**
     * Export motor as JSON
     */
    export() {

        return JSON.stringify({

            config:
                this.config,

            report:
                this.report()
        },
        null,
        2);
    }
}