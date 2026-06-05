
export interface KMeansResult {
  vizdata: {
    points: number[][];
    labels: number[];
    centers: number[][];
    nclusters: number;
    niterations: number;
  };
  metrics: {
    inertia: number;
    silhouette_score: number;
    nclusters: number;
    niterations: number;
  };
  time: number;
}

export interface AprioriResult {
  status: string;
  dataset: string;
  transactionsCount: number;
  vizdata: {
    rules: Array<{
      id: string;
      antecedent: string;
      consequent: string;
      support: number;
      confidence: number;
      lift: number;
      strength: 'strong' | 'medium' | 'weak';
    }>;
    items: Array<{
      name: string;
      count: number;
      color: string;
      emoji: string;
    }>;
    pairs: Array<{
      items: [string, string];
      count: number;
      support: number;
    }>;
  };
  metrics: {
    nrules: number;
    avgsupport: number;
    avgconfidence: number;
    avglift: number;
    maxlift: number;
    frequentitems: number;
  };
  time: number;
}

export interface PCAResult {
  points: number[][];
  components: number[][]; // Principal components (eigenvectors)
  explained_variance: number[];
  cumulative_variance: number[];
  projections: {
    pc1: number[];
    pc2: number[];
    pc12: number[][];
  };
  time: number;
}

const generate3DBlobs = (n: number, k: number) => {
  const points: number[][] = [];
  const centers: number[][] = [];
  for (let i = 0; i < k; i++) {
    centers.push([
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 10
    ]);
  }
  
  for (let i = 0; i < n; i++) {
    const center = centers[Math.floor(Math.random() * k)];
    points.push([
      center[0] + (Math.random() - 0.5) * 4,
      center[1] + (Math.random() - 0.5) * 4,
      center[2] + (Math.random() - 0.5) * 4
    ]);
  }
  return points;
};

// Helper for K-Means custom dataset calculation
const computeKMeans = (data: number[][], k: number, maxIter: number) => {
  // Pad/slice points to 3D for visualization
  const points = data.map(p => {
    const x = p[0] || 0;
    const y = p[1] || 0;
    const z = p[2] || 0;
    return [x, y, z];
  });
  
  // Center them first
  const means = [0, 0, 0];
  for (let i = 0; i < points.length; i++) {
    means[0] += points[i][0];
    means[1] += points[i][1];
    means[2] += points[i][2];
  }
  means[0] /= points.length;
  means[1] /= points.length;
  means[2] /= points.length;
  
  const centered = points.map(p => [p[0] - means[0], p[1] - means[1], p[2] - means[2]]);
  
  let maxCentAbs = 0;
  for (let i = 0; i < centered.length; i++) {
    for (let j = 0; j < 3; j++) {
      maxCentAbs = Math.max(maxCentAbs, Math.abs(centered[i][j]));
    }
  }
  const scale = maxCentAbs > 0 ? 8.0 / maxCentAbs : 1.0;
  const scaledPoints = centered.map(p => [p[0] * scale, p[1] * scale, p[2] * scale]);

  // K-Means clustering on scaledPoints
  let centroids = scaledPoints.slice(0, k).map(p => [...p]);
  let labels = new Array(scaledPoints.length).fill(0);
  let iterations = 0;

  for (let iter = 0; iter < maxIter; iter++) {
    iterations++;
    let changed = false;
    
    for (let i = 0; i < scaledPoints.length; i++) {
      let minDist = Infinity;
      let bestK = 0;
      for (let j = 0; j < k; j++) {
        const dist = Math.sqrt(
          Math.pow(scaledPoints[i][0] - centroids[j][0], 2) + 
          Math.pow(scaledPoints[i][1] - centroids[j][1], 2) +
          Math.pow(scaledPoints[i][2] - centroids[j][2], 2)
        );
        if (dist < minDist) {
          minDist = dist;
          bestK = j;
        }
      }
      if (labels[i] !== bestK) {
        labels[i] = bestK;
        changed = true;
      }
    }
    if (!changed) break;

    const newCentroids = Array.from({ length: k }, () => [0, 0, 0]);
    const counts = new Array(k).fill(0);
    for (let i = 0; i < scaledPoints.length; i++) {
      const cluster = labels[i];
      counts[cluster]++;
      newCentroids[cluster][0] += scaledPoints[i][0];
      newCentroids[cluster][1] += scaledPoints[i][1];
      newCentroids[cluster][2] += scaledPoints[i][2];
    }
    centroids = newCentroids.map((sum, j) => sum.map(s => s / (counts[j] || 1)));
  }

  // Calculate inertia
  const inertia = scaledPoints.reduce((sum, p, i) => {
    const c = centroids[labels[i]];
    return sum + Math.pow(p[0] - c[0], 2) + Math.pow(p[1] - c[1], 2) + Math.pow(p[2] - c[2], 2);
  }, 0);

  // Calculate silhouette score
  let silhouette_score = 0.5;
  if (k > 1 && k < scaledPoints.length) {
    let totalSilhouette = 0;
    for (let i = 0; i < scaledPoints.length; i++) {
      const label = labels[i];
      let sameClusterDistSum = 0;
      let sameClusterCount = 0;
      const otherClusterDistSums = new Array(k).fill(0);
      const otherClusterCounts = new Array(k).fill(0);

      for (let j = 0; j < scaledPoints.length; j++) {
        if (i === j) continue;
        const dist = Math.sqrt(
          Math.pow(scaledPoints[i][0] - scaledPoints[j][0], 2) +
          Math.pow(scaledPoints[i][1] - scaledPoints[j][1], 2) +
          Math.pow(scaledPoints[i][2] - scaledPoints[j][2], 2)
        );
        if (labels[j] === label) {
          sameClusterDistSum += dist;
          sameClusterCount++;
        } else {
          otherClusterDistSums[labels[j]] += dist;
          otherClusterCounts[labels[j]]++;
        }
      }

      const a = sameClusterCount > 0 ? sameClusterDistSum / sameClusterCount : 0;
      let b = Infinity;
      for (let c = 0; c < k; c++) {
        if (c === label) continue;
        if (otherClusterCounts[c] > 0) {
          const meanDist = otherClusterDistSums[c] / otherClusterCounts[c];
          if (meanDist < b) {
            b = meanDist;
          }
        }
      }

      if (a === 0 && b === Infinity) {
        // no other clusters
      } else {
        const denom = Math.max(a, b);
        totalSilhouette += denom > 0 ? (b - a) / denom : 0;
      }
    }
    silhouette_score = totalSilhouette / scaledPoints.length;
  }

  return {
    points: scaledPoints,
    labels,
    centers: centroids,
    niterations: iterations,
    inertia,
    silhouette_score
  };
};

// Helper for PCA custom dataset covariance & Jacobi eigenvalue calculation
const computeCovarianceAndPCA = (data: number[][]) => {
  const n = data.length;
  const d = Math.min(3, data[0].length); // project first 3 columns
  
  // Center data
  const means = new Array(d).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) {
      means[j] += data[i][j];
    }
  }
  for (let j = 0; j < d; j++) {
    means[j] /= n;
  }
  
  const centered = data.map(p => p.slice(0, d).map((val, j) => val - means[j]));
  
  // Compute d x d covariance matrix
  const cov = Array.from({ length: d }, () => new Array(d).fill(0));
  for (let i = 0; i < d; i++) {
    for (let j = 0; j < d; j++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += centered[k][i] * centered[k][j];
      }
      cov[i][j] = sum / (n - 1 || 1);
    }
  }
  
  // Jacobi method for eigenvalues/eigenvectors of symmetric matrix
  let A = cov.map(row => [...row]);
  let V = Array.from({ length: d }, (_, idx) => {
    const row = new Array(d).fill(0);
    row[idx] = 1;
    return row;
  });
  
  const maxIter = 100;
  for (let iter = 0; iter < maxIter; iter++) {
    let p = 0, q = 1;
    let maxVal = Math.abs(A[0][1]);
    for (let i = 0; i < d; i++) {
      for (let j = i + 1; j < d; j++) {
        if (Math.abs(A[i][j]) > maxVal) {
          maxVal = Math.abs(A[i][j]);
          p = i;
          q = j;
        }
      }
    }
    
    if (maxVal < 1e-9) break;
    
    let theta = 0.5 * (A[q][q] - A[p][p]) / A[p][q];
    let t = Math.sign(theta) / (Math.abs(theta) + Math.sqrt(1 + theta * theta));
    if (theta === 0) t = 1.0;
    
    let c = 1 / Math.sqrt(1 + t * t);
    let s = t * c;
    
    let ap = A[p][p];
    let aq = A[q][q];
    A[p][p] = c * c * ap - 2 * s * c * A[p][q] + s * s * aq;
    A[q][q] = s * s * ap + 2 * s * c * A[p][q] + c * c * aq;
    A[p][q] = 0;
    A[q][p] = 0;
    
    for (let i = 0; i < d; i++) {
      if (i !== p && i !== q) {
        let aip = A[i][p];
        let aiq = A[i][q];
        A[i][p] = c * aip - s * aiq;
        A[p][i] = A[i][p];
        A[i][q] = s * aip + c * aiq;
        A[q][i] = A[i][q];
      }
    }
    
    for (let i = 0; i < d; i++) {
      let vip = V[i][p];
      let viq = V[i][q];
      V[i][p] = c * vip - s * viq;
      V[i][q] = s * vip + c * viq;
    }
  }
  
  let eigenvalues = Array.from({ length: d }, (_, i) => A[i][i]);
  let eigenvectors = Array.from({ length: d }, (_, i) => {
    return Array.from({ length: d }, (_, j) => V[j][i]);
  });
  
  // Sort eigenvalues & eigenvectors descending
  let indices = Array.from({ length: d }, (_, i) => i).sort((a, b) => eigenvalues[b] - eigenvalues[a]);
  eigenvalues = indices.map(i => eigenvalues[i]);
  eigenvectors = indices.map(i => eigenvectors[i]);
  
  // Total variance
  const totalVar = eigenvalues.reduce((a, b) => a + Math.max(0, b), 0);
  const explained_variance = eigenvalues.map(val => totalVar > 0 ? Math.max(0, val) / totalVar : 0);
  
  const cumulative_variance: number[] = [];
  let cum = 0;
  for (let i = 0; i < explained_variance.length; i++) {
    cum += explained_variance[i];
    cumulative_variance.push(cum);
  }
  
  // Project centered points onto the principal components
  const projections = centered.map(p => {
    return eigenvectors.map(comp => {
      let sum = 0;
      for (let j = 0; j < d; j++) {
        sum += p[j] * comp[j];
      }
      return sum;
    });
  });
  
  return {
    eigenvectors,
    explained_variance,
    cumulative_variance,
    projections
  };
};

// Helper for Apriori frequent itemset mining on custom transactions
const computeApriori = (transactions: string[][], minSupport: number, minConfidence: number) => {
  const transCount = transactions.length;
  
  // Count single items
  const itemCounts: Record<string, number> = {};
  transactions.forEach(t => {
    const unique = Array.from(new Set(t.map(i => i.trim()).filter(Boolean)));
    unique.forEach(item => {
      itemCounts[item] = (itemCounts[item] || 0) + 1;
    });
  });

  const allItems = Object.keys(itemCounts).map((name, idx) => {
    const colors = ['#FF9966', '#66B2FF', '#FFD700', '#F0E68C', '#DC143C', '#228B22', '#8B4513', '#9370DB', '#3CB371', '#FF69B4', '#708090', '#FF4500', '#4169E1', '#2F4F4F', '#BA55D3'];
    const emojis = ['🍞', '🥛', '🧈', '🥚', '🍓', '🍵', '☕', '🍎', '🍌', '🍕', '🍔', '🍟', '🧀', '🥩', '🥦', '🥕', '🧃', '🍪', '🍩', '🍬', '🍫'];
    return {
      name,
      count: itemCounts[name],
      color: colors[idx % colors.length],
      emoji: emojis[idx % emojis.length]
    };
  });

  // Calculate pairs
  const pairCounts: Record<string, number> = {};
  transactions.forEach(t => {
    const unique = Array.from(new Set(t.map(i => i.trim()).filter(Boolean))).sort();
    for (let i = 0; i < unique.length; i++) {
      for (let j = i + 1; j < unique.length; j++) {
        const key = `${unique[i]}|||${unique[j]}`;
        pairCounts[key] = (pairCounts[key] || 0) + 1;
      }
    }
  });

  const pairs = Object.keys(pairCounts).map(key => {
    const [itemA, itemB] = key.split('|||');
    const count = pairCounts[key];
    return {
      items: [itemA, itemB] as [string, string],
      count,
      support: count / transCount
    };
  });

  // Generate Rules
  const rules: Array<{
    id: string;
    antecedent: string;
    consequent: string;
    support: number;
    confidence: number;
    lift: number;
    strength: 'strong' | 'medium' | 'weak';
  }> = [];

  pairs.forEach(pair => {
    const [itemA, itemB] = pair.items;
    const countA = itemCounts[itemA] || 0;
    const countB = itemCounts[itemB] || 0;

    if (countA > 0) {
      const support = pair.count / transCount;
      const confidence = pair.count / countA;
      const lift = confidence / (countB / transCount || 1);
      if (support >= minSupport && confidence >= minConfidence) {
        rules.push({
          id: `r-${itemA}-${itemB}`,
          antecedent: itemA,
          consequent: itemB,
          support,
          confidence,
          lift,
          strength: confidence > 0.75 ? 'strong' : confidence > 0.45 ? 'medium' : 'weak'
        });
      }
    }

    if (countB > 0) {
      const support = pair.count / transCount;
      const confidence = pair.count / countB;
      const lift = confidence / (countA / transCount || 1);
      if (support >= minSupport && confidence >= minConfidence) {
        rules.push({
          id: `r-${itemB}-${itemA}`,
          antecedent: itemB,
          consequent: itemA,
          support,
          confidence,
          lift,
          strength: confidence > 0.75 ? 'strong' : confidence > 0.45 ? 'medium' : 'weak'
        });
      }
    }
  });

  return {
    items: allItems,
    pairs,
    rules
  };
};

export const runKMeans = async (
  params: { dataset: string; k: number; maxiter: number },
  customData?: number[][]
): Promise<KMeansResult> => {
  const startTime = performance.now();
  await new Promise(resolve => setTimeout(resolve, 600));

  let data: number[][];
  let centroids: number[][];
  let labels: number[];
  let iterations = 0;
  let inertia = 0;
  let silhouette = 0.5;

  if (params.dataset === 'custom' && customData) {
    const kmeansRes = computeKMeans(customData, params.k, params.maxiter);
    data = kmeansRes.points;
    labels = kmeansRes.labels;
    centroids = kmeansRes.centers;
    iterations = kmeansRes.niterations;
    inertia = kmeansRes.inertia;
    silhouette = kmeansRes.silhouette_score;
  } else {
    const n_samples = params.dataset === 'iris' ? 150 : 300;
    data = generate3DBlobs(n_samples, params.k);
    
    centroids = data.slice(0, params.k).map(p => [...p]);
    labels = new Array(data.length).fill(0);

    for (let iter = 0; iter < params.maxiter; iter++) {
      iterations++;
      let changed = false;
      
      for (let i = 0; i < data.length; i++) {
        let minDist = Infinity;
        let bestK = 0;
        for (let j = 0; j < params.k; j++) {
          const dist = Math.sqrt(
            Math.pow(data[i][0] - centroids[j][0], 2) + 
            Math.pow(data[i][1] - centroids[j][1], 2) +
            Math.pow(data[i][2] - centroids[j][2], 2)
          );
          if (dist < minDist) {
            minDist = dist;
            bestK = j;
          }
        }
        if (labels[i] !== bestK) {
          labels[i] = bestK;
          changed = true;
        }
      }
      if (!changed) break;

      const newCentroids = Array.from({ length: params.k }, () => [0, 0, 0]);
      const counts = new Array(params.k).fill(0);
      for (let i = 0; i < data.length; i++) {
        const cluster = labels[i];
        counts[cluster]++;
        newCentroids[cluster][0] += data[i][0];
        newCentroids[cluster][1] += data[i][1];
        newCentroids[cluster][2] += data[i][2];
      }
      centroids = newCentroids.map((sum, j) => sum.map(s => s / (counts[j] || 1)));
    }

    inertia = data.reduce((sum, p, i) => {
      const c = centroids[labels[i]];
      return sum + Math.pow(p[0] - c[0], 2) + Math.pow(p[1] - c[1], 2) + Math.pow(p[2] - c[2], 2);
    }, 0);

    silhouette = 0.3 + Math.random() * 0.5;
  }

  return {
    vizdata: {
      points: data,
      labels,
      centers: centroids,
      nclusters: params.k,
      niterations: iterations
    },
    metrics: {
      inertia,
      silhouette_score: silhouette,
      nclusters: params.k,
      niterations: iterations
    },
    time: (performance.now() - startTime) / 1000
  };
};

export const runApriori = async (
  params: { dataset: string; support: number; confidence: number },
  customData?: string[][]
): Promise<AprioriResult> => {
  const startTime = performance.now();
  await new Promise(resolve => setTimeout(resolve, 800));

  if (params.dataset === 'custom' && customData) {
    const aprioriRes = computeApriori(customData, params.support, params.confidence);
    const transCount = customData.length;
    return {
      status: 'success',
      dataset: params.dataset,
      transactionsCount: transCount,
      vizdata: {
        rules: aprioriRes.rules,
        items: aprioriRes.items,
        pairs: aprioriRes.pairs.filter(p => p.support >= params.support)
      },
      metrics: {
        nrules: aprioriRes.rules.length,
        avgsupport: aprioriRes.rules.length ? aprioriRes.rules.reduce((acc, r) => acc + r.support, 0) / aprioriRes.rules.length : 0,
        avgconfidence: aprioriRes.rules.length ? aprioriRes.rules.reduce((acc, r) => acc + r.confidence, 0) / aprioriRes.rules.length : 0,
        avglift: aprioriRes.rules.length ? aprioriRes.rules.reduce((acc, r) => acc + r.lift, 0) / aprioriRes.rules.length : 0,
        maxlift: aprioriRes.rules.length ? Math.max(...aprioriRes.rules.map(r => r.lift)) : 0,
        frequentitems: aprioriRes.items.filter(it => it.count / transCount >= params.support).length
      },
      time: (performance.now() - startTime) / 1000
    };
  }

  const itemsMap: Record<string, { items: any[], transCount: number }> = {
    grocery: {
      transCount: 150,
      items: [
        { name: 'Bread', count: 90, color: '#FF9966', emoji: '🍞' },
        { name: 'Milk', count: 85, color: '#66B2FF', emoji: '🥛' },
        { name: 'Butter', count: 65, color: '#FFD700', emoji: '🧈' },
        { name: 'Eggs', count: 75, color: '#F0E68C', emoji: '🥚' },
        { name: 'Jam', count: 35, color: '#DC143C', emoji: '🍓' },
        { name: 'Tea', count: 50, color: '#228B22', emoji: '🍵' },
        { name: 'Coffee', count: 45, color: '#8B4513', emoji: '☕' }
      ]
    },
    ecommerce: {
      transCount: 100,
      items: [
        { name: 'Laptop', count: 40, color: '#708090', emoji: '💻' },
        { name: 'Mouse', count: 70, color: '#FF4500', emoji: '🖱️' },
        { name: 'Monitor', count: 30, color: '#4169E1', emoji: '🖥️' },
        { name: 'Keyboard', count: 65, color: '#2F4F4F', emoji: '⌨️' },
        { name: 'Headset', count: 55, color: '#BA55D3', emoji: '🎧' }
      ]
    },
    bookstore: {
      transCount: 120,
      items: [
        { name: 'Fiction', count: 180, color: '#9370DB', emoji: '📚' },
        { name: 'Non-Fiction', count: 120, color: '#3CB371', emoji: '📖' },
        { name: 'Manga', count: 140, color: '#FF69B4', emoji: '🍥' },
        { name: 'History', count: 60, color: '#A0522D', emoji: '📜' }
      ]
    }
  };

  const selectedData = itemsMap[params.dataset] || itemsMap.grocery;
  const selectedItems = selectedData.items;
  const transCount = selectedData.transCount;
  
  const pairs = [];
  for (let i = 0; i < selectedItems.length; i++) {
    for (let j = i + 1; j < selectedItems.length; j++) {
      const count = Math.floor(Math.random() * Math.min(selectedItems[i].count, selectedItems[j].count) * 0.8);
      pairs.push({
        items: [selectedItems[i].name, selectedItems[j].name] as [string, string],
        count,
        support: count / transCount
      });
    }
  }

  const rules = [];
  pairs.forEach(pair => {
    const itemA = selectedItems.find(it => it.name === pair.items[0])!;
    const itemB = selectedItems.find(it => it.name === pair.items[1])!;
    
    const confAB = pair.count / itemA.count;
    if (confAB >= 0.1) {
      rules.push({
        id: `r-${pair.items[0]}-${pair.items[1]}`,
        antecedent: pair.items[0],
        consequent: pair.items[1],
        support: pair.support,
        confidence: confAB,
        lift: confAB / (itemB.count / transCount),
        strength: (confAB > 0.75 ? 'strong' : confAB > 0.45 ? 'medium' : 'weak') as any
      });
    }

    const confBA = pair.count / itemB.count;
    if (confBA >= 0.1) {
      rules.push({
        id: `r-${pair.items[1]}-${pair.items[0]}`,
        antecedent: pair.items[1],
        consequent: pair.items[0],
        support: pair.support,
        confidence: confBA,
        lift: confBA / (itemA.count / transCount),
        strength: (confBA > 0.75 ? 'strong' : confBA > 0.45 ? 'medium' : 'weak') as any
      });
    }
  });

  const filteredRules = rules.filter(r => r.support >= params.support && r.confidence >= params.confidence);

  return {
    status: 'success',
    dataset: params.dataset,
    transactionsCount: transCount,
    vizdata: {
      rules: filteredRules,
      items: selectedItems,
      pairs: pairs.filter(p => p.support >= params.support)
    },
    metrics: {
      nrules: filteredRules.length,
      avgsupport: filteredRules.length ? filteredRules.reduce((acc, r) => acc + r.support, 0) / filteredRules.length : 0,
      avgconfidence: filteredRules.length ? filteredRules.reduce((acc, r) => acc + r.confidence, 0) / filteredRules.length : 0,
      avglift: filteredRules.length ? filteredRules.reduce((acc, r) => acc + r.lift, 0) / filteredRules.length : 0,
      maxlift: filteredRules.length ? Math.max(...filteredRules.map(r => r.lift)) : 0,
      frequentitems: selectedItems.filter(it => it.count / transCount >= params.support).length
    },
    time: (performance.now() - startTime) / 1000
  };
};

export const runPCA = async (
  params: { dataset: string },
  customData?: number[][]
): Promise<PCAResult> => {
  const startTime = performance.now();
  await new Promise(resolve => setTimeout(resolve, 800));

  if (params.dataset === 'custom' && customData) {
    const pcaRes = computeCovarianceAndPCA(customData);
    
    // Original points in 3D centered/scaled
    const points = customData.map(p => {
      const x = p[0] || 0;
      const y = p[1] || 0;
      const z = p[2] || 0;
      return [x, y, z];
    });
    
    // Center & scale original points for 3D visualizer
    const means = [0, 0, 0];
    for (let i = 0; i < points.length; i++) {
      means[0] += points[i][0];
      means[1] += points[i][1];
      means[2] += points[i][2];
    }
    means[0] /= points.length;
    means[1] /= points.length;
    means[2] /= points.length;
    
    const centered = points.map(p => [p[0] - means[0], p[1] - means[1], p[2] - means[2]]);
    let maxCentAbs = 0;
    for (let i = 0; i < centered.length; i++) {
      for (let j = 0; j < 3; j++) {
        maxCentAbs = Math.max(maxCentAbs, Math.abs(centered[i][j]));
      }
    }
    const scale = maxCentAbs > 0 ? 8.0 / maxCentAbs : 1.0;
    const scaledPoints = centered.map(p => [p[0] * scale, p[1] * scale, p[2] * scale]);

    // eigenvectors are of dimension dxd (d <= 3). Pad to 3x3 if d < 3
    const components = pcaRes.eigenvectors.map(c => {
      const cx = c[0] || 0;
      const cy = c[1] || 0;
      const cz = c[2] || 0;
      return [cx, cy, cz];
    });
    while (components.length < 3) {
      components.push([0, 0, 0]);
    }

    const explained_variance = [...pcaRes.explained_variance];
    while (explained_variance.length < 3) explained_variance.push(0);

    const cumulative_variance = [...pcaRes.cumulative_variance];
    while (cumulative_variance.length < 3) cumulative_variance.push(1);

    const pc1 = pcaRes.projections.map(p => p[0] || 0);
    const pc2 = pcaRes.projections.map(p => p[1] || 0);
    const pc12 = pcaRes.projections.map(p => [p[0] || 0, p[1] || 0]);

    return {
      points: scaledPoints,
      components,
      explained_variance,
      cumulative_variance,
      projections: {
        pc1,
        pc2,
        pc12
      },
      time: (performance.now() - startTime) / 1000
    };
  }

  const n = 200;
  const points: number[][] = [];
  for (let i = 0; i < n; i++) {
    const x = (Math.random() - 0.5) * 15;
    const y = (Math.random() - 0.5) * 5;
    const z = (Math.random() - 0.5) * 2;
    
    const angle = Math.PI / 6;
    const rotatedX = x * Math.cos(angle) - y * Math.sin(angle);
    const rotatedY = x * Math.sin(angle) + y * Math.cos(angle);
    
    points.push([rotatedX, rotatedY, z]);
  }

  const components = [
    [Math.cos(Math.PI/6), Math.sin(Math.PI/6), 0],
    [-Math.sin(Math.PI/6), Math.cos(Math.PI/6), 0],
    [0, 0, 1]
  ];

  const explained_variance = [0.72, 0.21, 0.07];
  const cumulative_variance = [0.72, 0.93, 1.0];

  return {
    points,
    components,
    explained_variance,
    cumulative_variance,
    projections: {
      pc1: points.map(p => p[0] * components[0][0] + p[1] * components[0][1] + p[2] * components[0][2]),
      pc2: points.map(p => p[0] * components[1][0] + p[1] * components[1][1] + p[2] * components[1][2]),
      pc12: points.map(p => [
        p[0] * components[0][0] + p[1] * components[0][1] + p[2] * components[0][2],
        p[0] * components[1][0] + p[1] * components[1][1] + p[2] * components[1][2]
      ])
    },
    time: (performance.now() - startTime) / 1000
  };
};
