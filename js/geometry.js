// geometry.js

export class MotorGeometry {
    constructor({
        statorOD,
        statorID,
        stackLength,

        slots,
        poles,

        airGap,
        magnetThickness,

        rotorType = "outrunner"
    }) {
        const values = {
            statorOD,
            statorID,
            stackLength,
            slots,
            poles,
            airGap,
            magnetThickness
        };

        for (const [name, value] of Object.entries(values)) {
            if (!Number.isFinite(value) || value <= 0) {
                throw new RangeError(`${name} must be a positive finite number`);
            }
        }

        if (statorOD <= statorID) {
            throw new RangeError("statorOD must be greater than statorID");
        }

        if (!Number.isInteger(slots) || !Number.isInteger(poles)) {
            throw new RangeError("slots and poles must be integers");
        }

        this.statorOD = statorOD;           // mm
        this.statorID = statorID;           // mm
        this.stackLength = stackLength;     // mm

        this.slots = slots;
        this.poles = poles;

        this.airGap = airGap;               // mm
        this.magnetThickness = magnetThickness; // mm

        this.rotorType = rotorType;
    }

    get polePairs() {
        return this.poles / 2;
    }

    get statorRadiusOuter() {
        return this.statorOD / 2;
    }

    get statorRadiusInner() {
        return this.statorID / 2;
    }

    get meanAirgapRadius() {
        return (
            this.statorRadiusOuter +
            this.statorRadiusInner
        ) / 2;
    }

    get slotPitchMechanical() {
        return (2 * Math.PI) / this.slots;
    }

    get polePitchMechanical() {
        return (2 * Math.PI) / this.poles;
    }

    get polePitchLength() {
        return (
            2 *
            Math.PI *
            this.meanAirgapRadius /
            this.poles
        );
    }

    get slotPitchLength() {
        return (
            2 *
            Math.PI *
            this.meanAirgapRadius /
            this.slots
        );
    }

    get slotPerPolePerPhase() {
        return this.slots /
            (3 * this.poles);
    }

    get activeVolume() {

        const ro = this.statorRadiusOuter;
        const ri = this.statorRadiusInner;

        return (
            Math.PI *
            (ro * ro - ri * ri) *
            this.stackLength
        );
    }

    get airgapAreaPerPole() {

        const poleArcRatio = 0.8;

        return (
            this.polePitchLength *
            poleArcRatio *
            this.stackLength
        );
    }

    estimateToothWidth() {

        const circumference =
            2 *
            Math.PI *
            this.meanAirgapRadius;

        const slotOpeningFraction = 0.45;

        return (
            circumference /
            this.slots *
            (1 - slotOpeningFraction)
        );
    }

    estimateSlotArea() {

        const annulusArea =
            Math.PI *
            (
                Math.pow(this.statorRadiusOuter, 2) -
                Math.pow(this.statorRadiusInner, 2)
            );

        const copperRegionFraction = 0.35;

        return (
            annulusArea *
            copperRegionFraction /
            this.slots
        );
    }

    estimateMeanTurnLength() {

        const endTurnFactor = 1.8;

        const circumference =
            Math.PI *
            (
                this.statorOD +
                this.statorID
            ) / 2;

        return (
            circumference *
            endTurnFactor
        );
    }

    estimateMagnetArc(poleArcRatio = 0.8) {
        return (
            this.polePitchLength *
            poleArcRatio
        );
    }

    summary() {

        return {
            statorOD: this.statorOD,
            statorID: this.statorID,

            stackLength: this.stackLength,

            slots: this.slots,
            poles: this.poles,

            polePairs: this.polePairs,

            airGap: this.airGap,

            meanAirgapRadius:
                this.meanAirgapRadius,

            polePitchLength:
                this.polePitchLength,

            slotPitchLength:
                this.slotPitchLength,

            activeVolume:
                this.activeVolume,

            slotArea:
                this.estimateSlotArea(),

            toothWidth:
                this.estimateToothWidth(),

            meanTurnLength:
                this.estimateMeanTurnLength()
        };
    }
}