// solver.js

export class MotorSolver {

    constructor({
        geometry,
        magnetic,
        createWinding,
        createPerformance
    }) {

        this.geometry = geometry;
        this.magnetic = magnetic;

        this.createWinding =
            createWinding;

        this.createPerformance =
            createPerformance;
    }

    /**
     * Actual motor KV
     */
    calculateKV(
        turns
    ) {

        const winding =
            this.createWinding(
                turns
            );

        const performance =
            this.createPerformance(
                winding
            );

        return (
            performance.calculateKV()
        );
    }

    /**
     * Evaluate design
     */
    evaluate({
        turns,
        voltage,
        current
    }) {

        const winding =
            this.createWinding(
                turns
            );

        const performance =
            this.createPerformance(
                winding
            );

        const operatingPoint =
            performance.operatingPoint(
                voltage,
                current
            );

        return {

            turns,

            kv: performance
                .calculateKV(),

            kt: performance
                .calculateKt(),

            resistance: winding
                .phaseResistance(),

            inductance: winding
                .phaseInductance(),

            torque: operatingPoint
                .torque,

            rpm: operatingPoint
                .rpm,

            efficiency: operatingPoint
                .efficiency,

            power: operatingPoint
                .outputPower
        };
    }

    /**
     * Find turns to hit KV target
     */
    findTurnsForKV(
        targetKV,
        minTurns = 1,
        maxTurns = 100
    ) {

        let best = null;

        for (
            let turns = minTurns; turns <= maxTurns; turns++
        ) {

            const kv =
                this.calculateKV(
                    turns
                );

            const error =
                Math.abs(
                    kv -
                    targetKV
                );

            if (
                !best ||
                error <
                best.error
            ) {

                best = {

                    turns,

                    kv,

                    error
                };
            }
        }

        return best;
    }

    /**
     * Find turns for specified RPM
     * at supply voltage
     */
    findTurnsForRPM(
        targetRPM,
        voltage,
        minTurns = 1,
        maxTurns = 100
    ) {

        const targetKV =
            targetRPM /
            voltage;

        return this.findTurnsForKV(
            targetKV,
            minTurns,
            maxTurns
        );
    }

    /**
     * Generate KV sweep
     */
    kvSweep(
        minTurns = 1,
        maxTurns = 60
    ) {

        const result = [];

        for (
            let turns = minTurns; turns <= maxTurns; turns++
        ) {

            result.push({

                turns,

                kv: this.calculateKV(
                    turns
                )
            });
        }

        return result;
    }

    /**
     * Torque sweep
     */
    torqueSweep({
        voltage,
        current,
        minTurns = 1,
        maxTurns = 60
    }) {

        const result = [];

        for (
            let turns = minTurns; turns <= maxTurns; turns++
        ) {

            const point =
                this.evaluate({

                    turns,

                    voltage,

                    current
                });

            result.push({

                turns,

                torque: point.torque,

                rpm: point.rpm
            });
        }

        return result;
    }

    /**
     * Find highest efficiency
     */
    optimizeEfficiency({

        voltage,
        current,

        minTurns = 1,
        maxTurns = 60

    }) {

        let best = null;

        for (
            let turns = minTurns; turns <= maxTurns; turns++
        ) {

            const point =
                this.evaluate({

                    turns,

                    voltage,

                    current
                });

            if (
                !best ||
                point.efficiency >
                best.efficiency
            ) {

                best = point;
            }
        }

        return best;
    }

    /**
     * Find highest power
     */
    optimizePower({

        voltage,
        current,

        minTurns = 1,
        maxTurns = 60

    }) {

        let best = null;

        for (
            let turns = minTurns; turns <= maxTurns; turns++
        ) {

            const point =
                this.evaluate({

                    turns,

                    voltage,

                    current
                });

            if (
                !best ||
                point.power >
                best.power
            ) {

                best = point;
            }
        }

        return best;
    }

    /**
     * Find highest torque density
     */
    optimizeTorqueDensity({

        voltage,
        current,

        minTurns = 1,
        maxTurns = 60

    }) {

        let best = null;

        const volumeM3 =
            this.geometry
            .activeVolume *
            1e-9;

        for (
            let turns = minTurns; turns <= maxTurns; turns++
        ) {

            const point =
                this.evaluate({

                    turns,

                    voltage,

                    current
                });

            const density =
                point.torque /
                volumeM3;

            if (
                !best ||
                density >
                best.torqueDensity
            ) {

                best = {

                    ...point,

                    torqueDensity: density
                };
            }
        }

        return best;
    }

    /**
     * Wire optimisation
     */
    optimizeCurrentDensity({

        turns,
        current,

        minDensity = 3,
        maxDensity = 12,
        steps = 100

    }) {

        let best = null;

        for (
            let i = 0; i <= steps; i++
        ) {

            const density =
                minDensity +
                (
                    (
                        maxDensity -
                        minDensity
                    ) *
                    i /
                    steps
                );

            const area =
                current /
                density;

            const fill =
                (
                    area *
                    turns
                ) /
                this.geometry
                .estimateSlotArea();

            if (
                fill > 1
            ) {
                continue;
            }

            if (
                !best ||
                density <
                best.currentDensity
            ) {

                best = {

                    currentDensity: density,

                    wireArea: area,

                    slotFill: fill
                };
            }
        }

        return best;
    }

    /**
     * Full motor optimisation
     */
    optimizeMotor({

        targetKV,

        voltage,

        current

    }) {

        const kvSolution =
            this.findTurnsForKV(
                targetKV
            );

        const efficiencySolution =
            this.optimizeEfficiency({

                voltage,

                current,

                minTurns: Math.max(
                    1,
                    kvSolution.turns - 5
                ),

                maxTurns: kvSolution.turns + 5
            });

        const powerSolution =
            this.optimizePower({

                voltage,

                current,

                minTurns: Math.max(
                    1,
                    kvSolution.turns - 5
                ),

                maxTurns: kvSolution.turns + 5
            });

        const torqueSolution =
            this.optimizeTorqueDensity({

                voltage,

                current,

                minTurns: Math.max(
                    1,
                    kvSolution.turns - 5
                ),

                maxTurns: kvSolution.turns + 5
            });

        return {

            targetKV,

            kvSolution,

            efficiencySolution,

            powerSolution,

            torqueSolution
        };
    }
}