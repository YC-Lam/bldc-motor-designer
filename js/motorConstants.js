// motorConstants.js

export class MotorConstants {
    /**
     * KV (rpm/V) -> Kt (Nm/A)
     */
    static kvToKt(kv) {
        return 60 / (2 * Math.PI * kv);
    }

    /**
     * Kt (Nm/A) -> KV (rpm/V)
     */
    static ktToKv(kt) {
        return 60 / (2 * Math.PI * kt);
    }

    /**
     * KV (rpm/V) -> Ke (Vs/rad)
     *
     * SI units:
     * Kt ≈ Ke
     */
    static kvToKe(kv) {
        return this.kvToKt(kv);
    }

    /**
     * Ke (Vs/rad) -> KV (rpm/V)
     */
    static keToKv(ke) {

        return this.ktToKv(ke);
    }

    /**
     * Torque from phase current
     */
    static torqueFromCurrent(
        current,
        kv
    ) {

        return (
            current *
            this.kvToKt(kv)
        );
    }

    /**
     * Current from torque
     */
    static currentFromTorque(
        torque,
        kv
    ) {

        return (
            torque /
            this.kvToKt(kv)
        );
    }

    /**
     * Mechanical angular velocity
     */
    static rpmToRadPerSecond(
        rpm
    ) {

        return (
            rpm *
            2 *
            Math.PI /
            60
        );
    }

    /**
     * Mechanical RPM
     */
    static radPerSecondToRPM(
        omega
    ) {

        return (
            omega *
            60 /
            (
                2 *
                Math.PI
            )
        );
    }

    /**
     * Electrical frequency
     */
    static electricalFrequency(
        rpm,
        polePairs
    ) {

        return (
            rpm *
            polePairs /
            60
        );
    }

    /**
     * Synchronous speed
     */
    static synchronousRPM(
        electricalFrequency,
        polePairs
    ) {

        return (
            electricalFrequency *
            60 /
            polePairs
        );
    }

    /**
     * Back EMF
     *
     * E = Ke * ω
     */
    static backEMF(
        rpm,
        kv
    ) {

        const omega =
            this.rpmToRadPerSecond(
                rpm
            );

        const ke =
            this.kvToKe(kv);

        return (
            ke * omega
        );
    }

    /**
     * Ideal no-load RPM
     */
    static noLoadRPM(
        voltage,
        kv
    ) {

        return (
            voltage *
            kv
        );
    }

    /**
     * Loaded RPM estimate
     */
    static loadedRPM(
        voltage,
        current,
        phaseResistance,
        kv
    ) {

        const effectiveVoltage =
            voltage -
            current *
            phaseResistance;

        return (
            Math.max(
                0,
                effectiveVoltage
            ) * kv
        );
    }

    /**
     * Mechanical power
     */
    static mechanicalPower(
        torque,
        rpm
    ) {

        const omega =
            this.rpmToRadPerSecond(
                rpm
            );

        return (
            torque * omega
        );
    }

    /**
     * Electrical input power
     */
    static electricalPower(
        voltage,
        current
    ) {

        return (
            voltage *
            current
        );
    }

    /**
     * Efficiency
     */
    static efficiency(
        outputPower,
        inputPower
    ) {

        if (
            inputPower <= 0
        ) {
            return 0;
        }

        return (
            outputPower /
            inputPower
        );
    }

    /**
     * Phase EMF RMS
     *
     * E = 4.44 f N kw Φ
     */
    static phaseEMF(
        frequency,
        turns,
        windingFactor,
        fluxPerPole
    ) {

        return (
            4.44 *
            frequency *
            turns *
            windingFactor *
            fluxPerPole
        );
    }

    /**
     * Line-line voltage
     * Star connection
     */
    static phaseToLineVoltage(
        phaseVoltage
    ) {

        return (
            phaseVoltage *
            Math.sqrt(3)
        );
    }

    /**
     * Phase voltage
     * Star connection
     */
    static lineToPhaseVoltage(
        lineVoltage
    ) {

        return (
            lineVoltage /
            Math.sqrt(3)
        );
    }

    /**
     * Cogging frequency
     */
    static coggingFrequency(
        rpm,
        slots,
        poles
    ) {

        const gcd =
            this.gcd(
                slots,
                poles
            );

        const cogEvents =
            (
                slots *
                poles
            ) / gcd;

        return (
            rpm *
            cogEvents /
            60
        );
    }

    /**
     * Greatest common divisor
     */
    static gcd(
        a,
        b
    ) {

        while (b !== 0) {

            const t = b;

            b = a % b;

            a = t;
        }

        return a;
    }

    /**
     * Full constant summary
     */
    static summary(
        kv,
        polePairs
    ) {

        return {

            kv,

            kt: this.kvToKt(kv),

            ke: this.kvToKe(kv),

            polePairs,

            noLoadRPM12V: this.noLoadRPM(
                12,
                kv
            ),

            noLoadRPM24V: this.noLoadRPM(
                24,
                kv
            ),

            noLoadRPM48V: this.noLoadRPM(
                48,
                kv
            )
        };
    }
}