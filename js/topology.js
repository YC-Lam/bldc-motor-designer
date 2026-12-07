// topology.js

export class MotorTopology {

    constructor({
        slots,
        poles,
        phases = 3,
        windingType = "concentrated",
        coilPitch = 1
    }) {

        this.slots = slots;
        this.poles = poles;

        this.phases = phases;

        this.windingType =
            windingType;

        this.coilPitch =
            coilPitch;
    }

    get slotPoleKey() {

        return `${this.slots}N${this.poles}P`;
    }

    get polePairs() {

        return this.poles / 2;
    }

    get q() {

        return (
            this.slots /
            (
                this.phases *
                this.poles
            )
        );
    }

    /**
     * Electrical slot angle
     */
    slotElectricalAngle() {

        return (
            180 *
            this.poles /
            this.slots
        );
    }

    /**
     * Distribution factor kd
     */
    distributionFactor() {

        const q = this.q;

        if (!Number.isFinite(q) || q <= 0)
            return 0;

        const alpha =
            this.slotElectricalAngle() *
            Math.PI /
            180;

        const numerator =
            Math.sin(
                q * alpha / 2
            );

        const denominator =
            q *
            Math.sin(
                alpha / 2
            );

        return (
            numerator /
            denominator
        );
    }

    /**
     * Pitch factor kp
     */
    pitchFactor() {

        const epsilon =
            (
                1 -
                this.coilPitch
            ) *
            Math.PI;

        return Math.cos(
            epsilon / 2
        );
    }

    /**
     * Winding factor
     */
    windingFactor() {

        const presets = {

            "12N14P": 0.95,
            "12N10P": 0.933,
            "24N22P": 0.96,
            "24N28P": 0.97,
            "9N12P": 0.866,
            "18N20P": 0.96
        };

        if (
            presets[
                this.slotPoleKey
            ]
        ) {

            return presets[
                this.slotPoleKey
            ];
        }

        return (
            this.distributionFactor() *
            this.pitchFactor()
        );
    }

    /**
     * Slots/pole/phase
     */
    slotsPerPolePerPhase() {

        return this.q;
    }

    /**
     * Fractional slot?
     */
    isFractionalSlot() {

        return (
            this.q % 1 !== 0
        );
    }

    /**
     * Least common multiple
     */
    static lcm(a, b) {

        return (
            Math.abs(
                a * b
            ) /
            MotorTopology.gcd(
                a,
                b
            )
        );
    }

    static gcd(a, b) {

        while (b !== 0) {

            const t = b;

            b = a % b;

            a = t;
        }

        return a;
    }

    /**
     * Cogging periods/rev
     */
    coggingPeriods() {

        return (
            MotorTopology.lcm(
                this.slots,
                this.poles
            )
        );
    }

    /**
     * Cogging frequency
     */
    coggingFrequency(
        rpm
    ) {

        return (
            rpm *
            this.coggingPeriods()
            /
            60
        );
    }

    /**
     * Common motor type
     */
    recommendedApplication() {

        const key =
            this.slotPoleKey;

        const applications = {

            "12N14P":
                "Drone Outrunner",

            "12N10P":
                "RC Aircraft",

            "9N12P":
                "Small Outrunner",

            "24N22P":
                "Reaction Wheel / Gimbal",

            "24N28P":
                "Precision Servo",

            "18N20P":
                "Industrial Servo"
        };

        return (
            applications[key]
            ??
            "Custom PMSM"
        );
    }

    /**
     * EMF shape
     */
    emfType() {

        const q = this.q;

        if (q < 0.5)
            return "Trapezoidal";

        if (q < 1)
            return "Hybrid";

        return "Sinusoidal";
    }

    /**
     * Harmonic score
     */
    harmonicContent() {

        const kw =
            this.windingFactor();

        return (
            1 -
            kw
        );
    }

    /**
     * Generate phase assignment
     *
     * Basic concentrated winding
     */
    phaseLayout() {

        const phases = [
            "A",
            "B",
            "C",
            "a",
            "b",
            "c"
        ];

        const result = [];

        for (
            let i = 0;
            i < this.slots;
            i++
        ) {

            result.push({

                slot: i + 1,

                phase:
                    phases[
                    i %
                    phases.length
                    ]
            });
        }

        return result;
    }

    /**
     * Summary
     */
    summary() {

        return {

            slots:
                this.slots,

            poles:
                this.poles,

            polePairs:
                this.polePairs,

            q:
                this.q,

            windingType:
                this.windingType,

            windingFactor:
                this.windingFactor(),

            distributionFactor:
                this.distributionFactor(),

            pitchFactor:
                this.pitchFactor(),

            coggingPeriods:
                this.coggingPeriods(),

            emfType:
                this.emfType(),

            harmonicContent:
                this.harmonicContent(),

            application:
                this.recommendedApplication()
        };
    }
}