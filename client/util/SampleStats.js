"use strict";

/**
 * Fixed-capacity ring buffer of numeric samples with cached sorting and
 * basic statistics (percentiles, mean, trimmed mean, stddev, ...).
 */
class SampleStats {
  constructor(capacity) {
    this.idx = 0;
    this.count = 0;
    this.sorted = null;
    this.capacity = capacity;
    this.buf = new Float64Array(capacity);
  }

  push(value) {
    this.buf[this.idx] = value;
    this.idx = (this.idx + 1) % this.capacity;
    if (this.count < this.capacity) {
      this.count++;
    }
    this.sorted = null;
  }

  get size() {
    return this.count;
  }

  clear() {
    this.idx = 0;
    this.count = 0;
    this.sorted = null;
  }

  getSorted() {
    if (this.sorted) {
      return this.sorted;
    }
    const sorted = new Array(this.count);
    for (let i = 0; i < this.count; i++) {
      sorted[i] = this.buf[i];
    }
    sorted.sort((a, b) => a - b);
    this.sorted = sorted;
    return sorted;
  }

  /** Linearly interpolated percentile (0-100). */
  getP(percentile) {
    if (this.count === 0) {
      return 0;
    }
    const sorted = this.getSorted();
    if (this.count === 1) {
      return sorted[0];
    }
    const rank = (percentile / 100) * (this.count - 1);
    const lower = Math.floor(rank);
    const upper = Math.ceil(rank);
    return lower === upper ? sorted[lower] : sorted[lower] + (sorted[upper] - sorted[lower]) * (rank - lower);
  }

  get median() {
    return this.getP(50);
  }

  get mean() {
    if (this.count === 0) {
      return 0;
    }
    let sum = 0;
    for (let i = 0; i < this.count; i++) {
      sum += this.buf[i];
    }
    return sum / this.count;
  }

  /** Mean after dropping `trimPercent`% of samples from each end. */
  trimmedMean(trimPercent = 10) {
    if (this.count < 3) {
      return this.mean;
    }
    const sorted = this.getSorted();
    const trim = Math.floor((trimPercent / 100) * this.count);
    const start = trim;
    const end = this.count - trim;
    if (start >= end) {
      return this.median;
    }
    let sum = 0;
    for (let i = start; i < end; i++) {
      sum += sorted[i];
    }
    return sum / (end - start);
  }

  /** Fraction of samples strictly above `threshold`. */
  anomalyRate(threshold) {
    if (this.count === 0) {
      return 0;
    }
    let above = 0;
    for (let i = 0; i < this.count; i++) {
      if (this.buf[i] > threshold) {
        above++;
      }
    }
    return above / this.count;
  }

  countAbove(threshold) {
    let above = 0;
    for (let i = 0; i < this.count; i++) {
      if (this.buf[i] > threshold) {
        above++;
      }
    }
    return above;
  }

  get min() {
    if (this.count === 0) {
      return 0;
    }
    return this.getSorted()[0];
  }

  get max() {
    if (this.count === 0) {
      return 0;
    }
    return this.getSorted()[this.count - 1];
  }

  /** Population standard deviation. */
  get stddev() {
    if (this.count < 2) {
      return 0;
    }
    const mean = this.mean;
    let sumSq = 0;
    for (let i = 0; i < this.count; i++) {
      const diff = this.buf[i] - mean;
      sumSq += diff * diff;
    }
    return Math.sqrt(sumSq / this.count);
  }

  summary() {
    if (this.count === 0) {
      return "n=0";
    }
    return `n=${this.count} avg=${this.mean.toFixed(3)} med=${this.median.toFixed(3)} p75=${this.getP(75).toFixed(3)} p90=${this.getP(90).toFixed(3)} trim=${this.trimmedMean().toFixed(3)} sd=${this.stddev.toFixed(3)}`;
  }
}

exports.SampleStats = SampleStats;
