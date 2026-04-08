/**
 * Calculates the mean (average) of an array of numbers.
 * @param {number[]} data 
 * @returns {number}
 */
const calculateMean = (data) => {
    if (data.length === 0) return 0;
    const sum = data.reduce((acc, val) => acc + val, 0);
    return sum / data.length;
};

/**
 * Calculates the standard deviation of an array of numbers.
 * @param {number[]} data 
 * @param {number} mean 
 * @returns {number}
 */
const calculateStandardDeviation = (data, mean) => {
    if (data.length === 0) return 0;
    const squareDiffs = data.map((val) => Math.pow(val - mean, 2));
    const avgSquareDiff = calculateMean(squareDiffs);
    return Math.sqrt(avgSquareDiff);
};

/**
 * Calculates the Z-Score for a value.
 * @param {number} x - The value to check
 * @param {number} mean - Population mean
 * @param {number} stdDev - Population standard deviation
 * @returns {number}
 */
const calculateZScore = (x, mean, stdDev) => {
    if (stdDev === 0) return 0;
    return (x - mean) / stdDev;
};

module.exports = {
    calculateMean,
    calculateStandardDeviation,
    calculateZScore
};
