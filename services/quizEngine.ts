
import { AdaptiveQuiz, AdaptiveQuizQuestion, BloomLevel, AssessmentResult, QuizAttempt } from '../types';

// Static Pool of Adaptive Questions
const QUESTION_POOL: Record<string, AdaptiveQuizQuestion[]> = {
  kmeans: [
    { id: 'km-1', bloom_level: 'L1', learning_style_tags: ['Verbal', 'Sequential'], question_text: 'What is the primary function of "centroids" in K-Means?', options: ['To measure noise', 'To represent the center of a cluster', 'To reduce dimensions', 'To predict future labels'], correct_answer: 'To represent the center of a cluster', explanation: 'Centroids are the mean position of all points assigned to a specific group.' },
    { id: 'km-2', bloom_level: 'L2', learning_style_tags: ['Visual', 'Sensing'], question_text: 'How does the "Elbow Method" signify an optimal K?', options: ['When inertia increases sharply', 'When the curve becomes linear after a sharp drop', 'When the number of clusters equals the sample size', 'When all points belong to one cluster'], correct_answer: 'When the curve becomes linear after a sharp drop', explanation: 'The "elbow" represents the point where adding more clusters no longer significantly improves the compactness of the groups.' },
    { id: 'km-3', bloom_level: 'L3', learning_style_tags: ['Active', 'Sensing'], question_text: 'You have a dataset of customer spending. After 10 iterations, the centroids stop moving. What has happened?', options: ['The algorithm crashed', 'It has reached convergence', 'It is overfitting', 'The learning rate is too low'], correct_answer: 'It has reached convergence', explanation: 'Convergence in K-Means is reached when point assignments and centroids stabilize.' },
    { id: 'km-4', bloom_level: 'L4', learning_style_tags: ['Reflective', 'Global'], question_text: 'Why might K-Means fail to find natural clusters in a "crescent moon" shaped dataset?', options: ['Because K is too small', 'Because it assumes spherical cluster shapes', 'Because the data is too large', 'Because it only works on integers'], correct_answer: 'Because it assumes spherical cluster shapes', explanation: 'K-Means uses Euclidean distance, which inherently favors circular/spherical groupings around a mean.' }
  ],
  pca: [
    { id: 'pca-1', bloom_level: 'L1', learning_style_tags: ['Verbal'], question_text: 'In PCA, what do "Principal Components" represent?', options: ['The original data features', 'The direction of maximum variance', 'The number of rows', 'Data outliers'], correct_answer: 'The direction of maximum variance', explanation: 'PCs are new, orthogonal axes that capture the most spread in the data.' },
    { id: 'pca-2', bloom_level: 'L2', learning_style_tags: ['Visual', 'Intuitive'], question_text: 'Why is it critical to center data (mean=0) before running PCA?', options: ['To save memory', 'To ensure the first component passes through the data centroid', 'To remove all negative numbers', 'To normalize labels'], correct_answer: 'To ensure the first component passes through the data centroid', explanation: 'Without centering, the covariance matrix calculation would be biased by the distance from the origin.' },
    { id: 'pca-3', bloom_level: 'L3', learning_style_tags: ['Active', 'Reflective'], question_text: 'If the first two principal components explain 95% of the total variance, what does this indicate about a 10-dimensional dataset?', options: ['The dataset is 2D', 'We can reduce the dimensions to 2 with minimal information loss', 'The remaining 8 components contain 95% of the data', 'The PCA implementation is faulty'], correct_answer: 'We can reduce the dimensions to 2 with minimal information loss', explanation: 'If PC1 and PC2 capture 95% of the variance, a 2D projection preserves almost all the pattern information of the original 10D space.' },
    { id: 'pca-4', bloom_level: 'L4', learning_style_tags: ['Global', 'Sensing'], question_text: 'How would a Scree Plot help you determine the number of principal components to retain?', options: ['By showing where the eigenvalues drop below 1.0 or level off', 'By displaying the correlation between original features', 'By plotting the data points in a 2D grid', 'By listing the raw text data descriptions'], correct_answer: 'By showing where the eigenvalues drop below 1.0 or level off', explanation: 'A scree plot shows eigenvalues sorted by size. The "elbow" point or Kaiser criterion (eigenvalue > 1) indicates the cutoff for retaining components.' }
  ],
  apriori: [
    { id: 'ap-1', bloom_level: 'L1', learning_style_tags: ['Sequential'], question_text: 'What does "Support" measure in association rules?', options: ['The probability of a rule being true', 'The frequency of an itemset in the database', 'The strength of an association', 'The number of unique items'], correct_answer: 'The frequency of an itemset in the database', explanation: 'Support is simply (transactions with itemset) / (total transactions).' },
    { id: 'ap-2', bloom_level: 'L3', learning_style_tags: ['Active', 'Sensing'], question_text: 'If {Bread, Milk} is infrequent, what does the Apriori Principle say about {Bread, Milk, Butter}?', options: ['It must be frequent', 'It must be infrequent', 'It has 50% support', 'It is a strong rule'], correct_answer: 'It must be infrequent', explanation: 'Downward Closure: No superset of an infrequent itemset can be frequent.' },
    { id: 'ap-3', bloom_level: 'L2', learning_style_tags: ['Intuitive', 'Verbal'], question_text: 'What is the key difference between Support and Confidence in Apriori?', options: ['Support is frequency of itemsets; Confidence is the conditional probability of the rule', 'Support measures rules; Confidence measures data size', 'Confidence is always higher than Support', 'Support only applies to single items'], correct_answer: 'Support is frequency of itemsets; Confidence is the conditional probability of the rule', explanation: 'Support is how often the itemset appears in all transactions, while Confidence is the likelihood that item Y is purchased given item X was purchased.' },
    { id: 'ap-4', bloom_level: 'L4', learning_style_tags: ['Global', 'Reflective'], question_text: 'Why does the Apriori algorithm perform candidate generation step-by-step instead of evaluating all possible itemsets at once?', options: ['To save memory and compute by pruning non-viable itemsets early', 'Because the database can only read one item at a time', 'To make the output easier for humans to read', 'Because the confidence of large itemsets is always zero'], correct_answer: 'To save memory and compute by pruning non-viable itemsets early', explanation: 'With d items, there are 2^d possible itemsets. Apriori uses the downward closure property to prune candidate itemsets whose subsets are already known to be infrequent, preventing exponential explosion.' }
  ]
};

export const generateAdaptiveQuiz = (
  topicId: string,
  profile: AssessmentResult,
  targetBloom: BloomLevel = 'L2'
): AdaptiveQuiz => {
  const pool = QUESTION_POOL[topicId] || QUESTION_POOL.kmeans;
  
  // Filter by Bloom Level (allow +/- 1 level)
  const bloomWeights = { 'L1': 1, 'L2': 2, 'L3': 3, 'L4': 4, 'L5': 5, 'L6': 6 };
  const targetWeight = bloomWeights[targetBloom];
  
  let selected = pool.filter(q => {
    const qWeight = bloomWeights[q.bloom_level];
    return Math.abs(qWeight - targetWeight) <= 1;
  });

  // If we don't have enough, just take from the whole pool
  if (selected.length < 3) selected = [...pool];

  // Preference for Learning Style tags
  const code = profile.profileCode; // e.g. "ASVS"
  const preferences = [
    code.includes('A') ? 'Active' : 'Reflective',
    code.includes('S') ? 'Sensing' : 'Intuitive',
    code.includes('V') ? 'Visual' : 'Verbal',
    code.includes('S') ? 'Sequential' : 'Global'
  ];

  selected.sort((a, b) => {
    const aMatch = a.learning_style_tags.filter(t => preferences.includes(t)).length;
    const bMatch = b.learning_style_tags.filter(t => preferences.includes(t)).length;
    return bMatch - aMatch;
  });

  return {
    quiz_id: `ADAP-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
    topic: topicId.toUpperCase(),
    target_bloom: targetBloom,
    questions: selected.slice(0, 5),
    dr_fox_intro: `Greetings! I've curated this ${targetBloom} assessment for your ${profile.profileLabel} profile. Let's see how your neural links are forming.`
  };
};

export const getDrFoxFeedback = (score: number, total: number): string => {
  const pct = (score / total) * 100;
  if (pct >= 90) return "Exceptional mastery! Your intuition for these patterns is becoming formidable.";
  if (pct >= 70) return "Solid understanding. A few concepts need a second pass, but you're on the right track.";
  if (pct >= 50) return "You've grasped the basics, but the complex logic still eludes you. Let's revisit the lab!";
  return "It seems we hit a few roadblocks. Don't worry—failures are just data points for learning.";
};

/**
 * Get a single question tailored to a module's topic and Bloom level
 */
export const getModuleQuestion = (
  topicId: string,
  bloomLevel: string
): AdaptiveQuizQuestion | null => {
  const normalizedTopic = topicId.toLowerCase();
  const pool = QUESTION_POOL[normalizedTopic] || [];
  const question = pool.find(q => q.bloom_level === bloomLevel);
  if (question) return question;
  // Fallback to any question in the pool if not found
  if (pool.length > 0) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return null;
};

// Dedicated Question Pool for Roadmap Mini-Quizzes (6 questions: 2 Easy, 2 Medium, 2 Difficult)
export const MINI_QUIZ_POOL: Record<string, AdaptiveQuizQuestion[]> = {
  kmeans: [
    // Easy
    { id: 'km_m_e1', bloom_level: 'L1', learning_style_tags: ['Verbal'], difficulty: 'Easy', question_text: 'What is the primary function of "centroids" in K-Means?', options: ['To measure noise', 'To represent the center of a cluster', 'To reduce dimensions', 'To predict future labels'], correct_answer: 'To represent the center of a cluster', explanation: 'Centroids are the geometric centers of the clusters, calculated as the mean of all points in the cluster.' },
    { id: 'km_m_e2', bloom_level: 'L1', learning_style_tags: ['Sequential'], difficulty: 'Easy', question_text: 'What does the "K" in K-Means represent?', options: ['The number of features', 'The number of iterations', 'The number of clusters', 'The learning rate'], correct_answer: 'The number of clusters', explanation: 'The parameter K defines the pre-specified number of clusters (groups) to partition the data into.' },
    { id: 'km_m_e3', bloom_level: 'L1', learning_style_tags: ['Visual'], difficulty: 'Easy', question_text: 'Which distance metric is most commonly used in standard K-Means?', options: ['Manhattan distance', 'Euclidean distance', 'Cosine similarity', 'Chebyshev distance'], correct_answer: 'Euclidean distance', explanation: 'Standard K-Means utilizes Euclidean (straight-line) distance to measure similarity and assign points to centroids.' },
    { id: 'km_m_e4', bloom_level: 'L1', learning_style_tags: ['Verbal'], difficulty: 'Easy', question_text: 'True or False: K-Means is a supervised learning algorithm.', options: ['True', 'False'], correct_answer: 'False', explanation: 'K-Means is unsupervised because it clusters unlabeled datasets without target classes.' },
    { id: 'km_m_e5', bloom_level: 'L1', learning_style_tags: ['Sequential'], difficulty: 'Easy', question_text: 'What is the first step of the K-Means algorithm after selecting K?', options: ['Assigning points', 'Updating centroids', 'Initializing centroids', 'Evaluating silhouette score'], correct_answer: 'Initializing centroids', explanation: 'K-Means starts by choosing initial positions for the K centroids, either randomly or via K-Means++.' },
    // Medium
    { id: 'km_m_m1', bloom_level: 'L2', learning_style_tags: ['Visual'], difficulty: 'Medium', question_text: 'How does the "Elbow Method" signify an optimal K?', options: ['When inertia increases sharply', 'When the curve becomes linear after a sharp drop', 'When the number of clusters equals the sample size', 'When all points belong to one cluster'], correct_answer: 'When the curve becomes linear after a sharp drop', explanation: 'The optimal K is located at the bend (elbow) where the rate of decrease in WCSS (inertia) slows down significantly.' },
    { id: 'km_m_m2', bloom_level: 'L2', learning_style_tags: ['Active'], difficulty: 'Medium', question_text: 'What happens when K-Means reaches convergence?', options: ['The algorithm crashes', 'Data points stop changing cluster assignments', 'The number of clusters decreases', 'The inertia becomes zero'], correct_answer: 'Data points stop changing cluster assignments', explanation: 'Convergence means the cluster assignments and centroid positions remain stable across successive iterations.' },
    { id: 'km_m_m3', bloom_level: 'L3', learning_style_tags: ['Active'], difficulty: 'Medium', question_text: 'How does K-Means++ improve standard K-Means?', options: ['By running faster iterations', 'By selecting initial centroids that are distant from each other', 'By finding arbitrary cluster shapes', 'By automatically choosing K'], correct_answer: 'By selecting initial centroids that are distant from each other', explanation: 'K-Means++ uses a probability distribution to spread out initial centroids, avoiding poor local minima.' },
    { id: 'km_m_m4', bloom_level: 'L2', learning_style_tags: ['Reflective'], difficulty: 'Medium', question_text: 'What is a common consequence of having outliers in your dataset when using K-Means?', options: ['They are ignored by distance calculations', 'They pull the centroids away from the dense clusters', 'They decrease the running time', 'They force K to increase'], correct_answer: 'They pull the centroids away from the dense clusters', explanation: 'Because K-Means uses the mean (average), outliers strongly influence and distort centroid coordinates.' },
    { id: 'km_m_m5', bloom_level: 'L2', learning_style_tags: ['Sensing'], difficulty: 'Medium', question_text: 'Which score evaluates clustering quality when true labels are NOT known?', options: ['Accuracy', 'F1 Score', 'Silhouette Coefficient', 'Mean Squared Error'], correct_answer: 'Silhouette Coefficient', explanation: 'The Silhouette score measures how close a point is to its own cluster compared to neighboring clusters.' },
    // Difficult
    { id: 'km_m_d1', bloom_level: 'L4', learning_style_tags: ['Visual'], difficulty: 'Difficult', question_text: 'Why might K-Means fail to find natural clusters in a "crescent moon" shaped dataset?', options: ['Because K is too small', 'Because it assumes spherical cluster shapes', 'Because the data is too large', 'Because it only works on integers'], correct_answer: 'Because it assumes spherical cluster shapes', explanation: 'Euclidean distance-based clustering inherently creates convex, spherical decision boundaries.' },
    { id: 'km_m_d2', bloom_level: 'L4', learning_style_tags: ['Reflective'], difficulty: 'Difficult', question_text: 'Which of the following is the mathematical objective function minimized by K-Means?', options: ['Maximizing inter-cluster variance', 'Minimizing within-cluster sum of squares', 'Minimizing the number of features', 'Maximizing entropy'], correct_answer: 'Minimizing within-cluster sum of squares', explanation: 'The objective of K-Means is to minimize the sum of squared distances between each point and its assigned centroid.' },
    { id: 'km_m_d3', bloom_level: 'L4', learning_style_tags: ['Global'], difficulty: 'Difficult', question_text: 'K-Means is a special limiting case of which probabilistic algorithm?', options: ['Expectation-Maximization (EM) for Gaussian Mixtures', 'Naive Bayes Classifiers', 'Logistic Regression', 'Principal Component Analysis'], correct_answer: 'Expectation-Maximization (EM) for Gaussian Mixtures', explanation: 'As the covariance variance approaches zero, soft GMM cluster probabilities collapse into hard assignments, matching K-Means.' },
    { id: 'km_m_d4', bloom_level: 'L4', learning_style_tags: ['Sequential'], difficulty: 'Difficult', question_text: 'What is the computational time complexity of K-Means per iteration, where N is samples, K is clusters, and D is dimensions?', options: ['O(N^2 * D)', 'O(N * K * D)', 'O(K^2 * D)', 'O(N * log N)'], correct_answer: 'O(N * K * D)', explanation: 'Each iteration computes distances between all N samples and K centroids across D features, resulting in O(N*K*D) complexity.' },
    { id: 'km_m_d5', bloom_level: 'L4', learning_style_tags: ['Sensing'], difficulty: 'Difficult', question_text: 'If a data point has a Silhouette coefficient of -0.8, what does this suggest?', options: ['The point is in the center of its cluster', 'The point is likely assigned to the wrong cluster', 'The point is an outlier but correctly grouped', 'The clustering is highly optimal'], correct_answer: 'The point is likely assigned to the wrong cluster', explanation: 'A negative Silhouette score means the average distance to points in its own cluster is greater than the distance to the nearest other cluster.' }
  ],
  pca: [
    // Easy
    { id: 'pca_m_e1', bloom_level: 'L1', learning_style_tags: ['Verbal'], difficulty: 'Easy', question_text: 'What does PCA stand for?', options: ['Predictive Component Analysis', 'Principal Component Analysis', 'Primary Correlation Assessment', 'Pattern Classification Algorithm'], correct_answer: 'Principal Component Analysis', explanation: 'PCA is short for Principal Component Analysis.' },
    { id: 'pca_m_e2', bloom_level: 'L1', learning_style_tags: ['Sequential'], difficulty: 'Easy', question_text: 'What is the primary goal of PCA?', options: ['Predict target variables', 'Reduce dimensionality while preserving variance', 'Group data into clusters', 'Classify text data'], correct_answer: 'Reduce dimensionality while preserving variance', explanation: 'PCA seeks to project high-dimensional data into fewer dimensions while retaining maximum possible variance.' },
    { id: 'pca_m_e3', bloom_level: 'L1', learning_style_tags: ['Verbal'], difficulty: 'Easy', question_text: 'In PCA, what do "Principal Components" represent?', options: ['The original data features', 'The direction of maximum variance', 'The number of rows', 'Data outliers'], correct_answer: 'The direction of maximum variance', explanation: 'Principal Components are new, uncorrelated axes aligned with directions of maximum data spread.' },
    { id: 'pca_m_e4', bloom_level: 'L1', learning_style_tags: ['Verbal'], difficulty: 'Easy', question_text: 'Is PCA a supervised or unsupervised learning technique?', options: ['Supervised', 'Unsupervised'], correct_answer: 'Unsupervised', explanation: 'PCA is unsupervised because it performs variance analysis without using class labels.' },
    { id: 'pca_m_e5', bloom_level: 'L1', learning_style_tags: ['Visual'], difficulty: 'Easy', question_text: 'A Scree plot is used in PCA to visualize:', options: ['Original feature correlations', 'Eigenvalues vs. principal component index', 'Data density clusters', 'Classification accuracy'], correct_answer: 'Eigenvalues vs. principal component index', explanation: 'A Scree plot graphs the eigenvalues (variance explained) for each component to determine the cut-off threshold.' },
    // Medium
    { id: 'pca_m_m1', bloom_level: 'L2', learning_style_tags: ['Visual'], difficulty: 'Medium', question_text: 'Why is it critical to center data (mean=0) before running PCA?', options: ['To save memory', 'To ensure the first component passes through the data centroid', 'To remove all negative numbers', 'To normalize labels'], correct_answer: 'To ensure the first component passes through the data centroid', explanation: 'Centering aligns the coordinate origin with the data center, making the covariance calculations valid.' },
    { id: 'pca_m_m2', bloom_level: 'L2', learning_style_tags: ['Visual', 'Intuitive'], difficulty: 'Medium', question_text: 'If the first two principal components explain 95% of the total variance, what does this indicate about a 10-dimensional dataset?', options: ['The dataset is 2D', 'We can reduce the dimensions to 2 with minimal information loss', 'The remaining 8 components contain 95% of the data', 'The PCA implementation is faulty'], correct_answer: 'We can reduce the dimensions to 2 with minimal information loss', explanation: 'A 2D projection preserves 95% of the variance, meaning it contains almost all of the dataset\'s information.' },
    { id: 'pca_m_m3', bloom_level: 'L2', learning_style_tags: ['Active'], difficulty: 'Medium', question_text: 'What does an eigenvalue represent in PCA?', options: ['The direction of the component', 'The amount of variance captured by that component', 'The number of original features', 'The scaling factor of the data'], correct_answer: 'The amount of variance captured by that component', explanation: 'Eigenvalues quantify the amount of variance (spread) aligned with each corresponding eigenvector.' },
    { id: 'pca_m_m4', bloom_level: 'L3', learning_style_tags: ['Reflective'], difficulty: 'Medium', question_text: 'Why is feature scaling (standardization) important before applying PCA?', options: ['To prevent features with larger scales from dominating the variance calculation', 'To convert non-numeric features to numbers', 'To remove outliers from the dataset', 'To reduce the dataset size'], correct_answer: 'To prevent features with larger scales from dominating the variance calculation', explanation: 'Standardization prevents variables with large units or ranges from artificially dominating the eigenvalues.' },
    { id: 'pca_m_m5', bloom_level: 'L2', learning_style_tags: ['Sensing'], difficulty: 'Medium', question_text: 'Principal components are orthogonal to each other. What does this mean?', options: ['They are parallel to each other', 'They are uncorrelated (at 90 degrees)', 'They have the same length', 'They point in the same direction'], correct_answer: 'They are uncorrelated (at 90 degrees)', explanation: 'Orthogonal components are perpendicular in space, which mathematically guarantees they represent zero correlation.' },
    // Difficult
    { id: 'pca_m_d1', bloom_level: 'L4', learning_style_tags: ['Global'], difficulty: 'Difficult', question_text: 'How would a Scree Plot help you determine the number of principal components to retain?', options: ['By showing where the eigenvalues drop below 1.0 or level off', 'By displaying the correlation between original features', 'By plotting the data points in a 2D grid', 'By listing the raw text data descriptions'], correct_answer: 'By showing where the eigenvalues drop below 1.0 or level off', explanation: 'We look for an "elbow" where eigenvalues drop sharply and then level off, retaining only components before the bend.' },
    { id: 'pca_m_d2', bloom_level: 'L4', learning_style_tags: ['Reflective'], difficulty: 'Difficult', question_text: 'How is SVD (Singular Value Decomposition) related to PCA?', options: ['SVD is a classification technique used to label PCA components', 'PCA is computed via the SVD of the centered data matrix', 'SVD is completely unrelated to PCA', 'SVD is only used to visualize PCA results'], correct_answer: 'PCA is computed via the SVD of the centered data matrix', explanation: 'SVD decomposes X directly, which yields the same components as eigen-decomposing the covariance matrix X^T * X, but is numerically more stable.' },
    { id: 'pca_m_d3', bloom_level: 'L4', learning_style_tags: ['Global'], difficulty: 'Difficult', question_text: 'For a dataset with N samples and D features, what is the maximum number of principal components PCA can produce?', options: ['D', 'N', 'min(N-1, D)', 'max(N, D)'], correct_answer: 'min(N-1, D)', explanation: 'PCA is constrained by both the rank of the data matrix (maximum N-1 components due to centering) and the number of features D.' },
    { id: 'pca_m_d4', bloom_level: 'L4', learning_style_tags: ['Sequential'], difficulty: 'Difficult', question_text: 'The sum of all eigenvalues of the covariance matrix is equal to:', options: ['The number of samples', 'The total variance of the original variables', 'The mean of the dataset', 'Zero'], correct_answer: 'The total variance of the original variables', explanation: 'The trace of the covariance matrix (sum of features\' variances) equals the sum of its eigenvalues.' },
    { id: 'pca_m_d5', bloom_level: 'L4', learning_style_tags: ['Sensing'], difficulty: 'Difficult', question_text: 'What is Kernel PCA used for?', options: ['Handling non-linear relationships in data', 'Compressing text documents', 'Faster computation of linear PCA', 'Removing outliers'], correct_answer: 'Handling non-linear relationships in data', explanation: 'Kernel PCA maps data to a high-dimensional space where non-linear patterns become linearly separable.' }
  ],
  apriori: [
    // Easy
    { id: 'ap_m_e1', bloom_level: 'L1', learning_style_tags: ['Verbal'], difficulty: 'Easy', question_text: 'What is the primary use of the Apriori algorithm?', options: ['Clustering numerical data', 'Association rule mining and frequent itemset discovery', 'Predicting stock prices', 'Dimensionality reduction'], correct_answer: 'Association rule mining and frequent itemset discovery', explanation: 'Apriori is designed to mine relationships (rules) between items in transaction databases.' },
    { id: 'ap_m_e2', bloom_level: 'L1', learning_style_tags: ['Sequential'], difficulty: 'Easy', question_text: 'What does "Support" measure in association rules?', options: ['The probability of a rule being true', 'The frequency of an itemset in the database', 'The strength of an association', 'The number of unique items'], correct_answer: 'The frequency of an itemset in the database', explanation: 'Support measures the proportion of transactions that contain the target itemset.' },
    { id: 'ap_m_e3', bloom_level: 'L1', learning_style_tags: ['Verbal'], difficulty: 'Easy', question_text: 'In the rule {Bread} -> {Butter}, what is {Bread} called?', options: ['Consequent', 'Antecedent', 'Support', 'Lift'], correct_answer: 'Antecedent', explanation: 'The antecedent is the item or itemset that is found in the "if" part of an association rule.' },
    { id: 'ap_m_e4', bloom_level: 'L1', learning_style_tags: ['Verbal'], difficulty: 'Easy', question_text: 'In the rule {Bread} -> {Butter}, what is {Butter} called?', options: ['Antecedent', 'Consequent', 'Confidence', 'Conviction'], correct_answer: 'Consequent', explanation: 'The consequent is the item or itemset that is found in the "then" part of the rule.' },
    { id: 'ap_m_e5', bloom_level: 'L1', learning_style_tags: ['Sensing'], difficulty: 'Easy', question_text: 'What is a transaction in market basket analysis?', options: ['A database query', 'A customer purchase containing a set of items', 'The profit margin of a product', 'A connection between servers'], correct_answer: 'A customer purchase containing a set of items', explanation: 'A transaction is an individual record of bought items (e.g. a checkout receipt).' },
    // Medium
    { id: 'ap_m_m1', bloom_level: 'L2', learning_style_tags: ['Active'], difficulty: 'Medium', question_text: 'If {Bread, Milk} is infrequent, what does the Apriori Principle say about {Bread, Milk, Butter}?', options: ['It must be frequent', 'It must be infrequent', 'It has 50% support', 'It is a strong rule'], correct_answer: 'It must be infrequent', explanation: 'The downward closure property states that if an itemset is infrequent, all of its supersets must also be infrequent.' },
    { id: 'ap_m_m2', bloom_level: 'L2', learning_style_tags: ['Verbal'], difficulty: 'Medium', question_text: 'What is the key difference between Support and Confidence in Apriori?', options: ['Support is frequency of itemsets; Confidence is the conditional probability of the rule', 'Support measures rules; Confidence measures data size', 'Confidence is always higher than Support', 'Support only applies to single items'], correct_answer: 'Support is frequency of itemsets; Confidence is the conditional probability of the rule', explanation: 'Support measures occurrence frequency in all purchases; Confidence is the probability of buying Y given that X is purchased.' },
    { id: 'ap_m_m3', bloom_level: 'L2', learning_style_tags: ['Sensing'], difficulty: 'Medium', question_text: 'What is the definition of Confidence(X -> Y)?', options: ['Support(X) / Support(Y)', 'Support(X U Y) / Support(X)', 'Support(X U Y) / Support(Y)', 'Support(X) * Support(Y)'], correct_answer: 'Support(X U Y) / Support(X)', explanation: 'Confidence measures the conditional probability that Y occurs given that X has occurred.' },
    { id: 'ap_m_m4', bloom_level: 'L3', learning_style_tags: ['Intuitive'], difficulty: 'Medium', question_text: 'A Lift value greater than 1.0 indicates:', options: ['Negative correlation between items', 'Positive correlation (items are bought together more often than expected)', 'No relationship between items', 'The rule is invalid'], correct_answer: 'Positive correlation (items are bought together more often than expected)', explanation: 'Lift > 1 means the antecedent and consequent appear together more frequently than if they were independent.' },
    { id: 'ap_m_m5', bloom_level: 'L2', learning_style_tags: ['Active'], difficulty: 'Medium', question_text: 'What does the "Prune" step do in the Apriori algorithm?', options: ['Deletes transactions from the database', 'Removes candidate itemsets whose subsets are not frequent', 'Generates larger candidates from smaller ones', 'Sorts items alphabetically'], correct_answer: 'Removes candidate itemsets whose subsets are not frequent', explanation: 'Pruning uses the Apriori principle to eliminate candidates that cannot possibly be frequent, without scanning the database.' },
    // Difficult
    { id: 'ap_m_d1', bloom_level: 'L4', learning_style_tags: ['Global'], difficulty: 'Difficult', question_text: 'Why does the Apriori algorithm perform candidate generation step-by-step instead of evaluating all possible itemsets at once?', options: ['To save memory and compute by pruning non-viable itemsets early', 'Because the database can only read one item at a time', 'To make the output easier for humans to read', 'Because the confidence of large itemsets is always zero'], correct_answer: 'To save memory and compute by pruning non-viable itemsets early', explanation: 'For d items, there are 2^d possible itemsets. Apriori restricts candidates to avoid evaluating this exponential number of combinations.' },
    { id: 'ap_m_d2', bloom_level: 'L4', learning_style_tags: ['Reflective'], difficulty: 'Difficult', question_text: 'What is the "rare item problem" in association rule mining?', options: ['Rare items are completely ignored by the database scans', 'A uniform support threshold misses interesting rules involving rare but valuable items', 'Rare items increase candidate size exponentially', 'Lift cannot be calculated for rare items'], correct_answer: 'A uniform support threshold misses interesting rules involving rare but valuable items', explanation: 'Using a high min_support threshold skips items that are purchased rarely but yield highly confident rules when bought.' },
    { id: 'ap_m_d3', bloom_level: 'L4', learning_style_tags: ['Global'], difficulty: 'Difficult', question_text: 'How does the FP-Growth algorithm improve upon the Apriori algorithm?', options: ['It runs in parallel on multiple servers', 'It avoids candidate generation by using a compressed tree structure in memory', 'It doesn\'t require database scans', 'It handles continuous variables directly'], correct_answer: 'It avoids candidate generation by using a compressed tree structure in memory', explanation: 'FP-Growth builds a tree representing transactions, and mines frequent itemsets directly from the tree structure in only two database scans.' },
    { id: 'ap_m_d4', bloom_level: 'L4', learning_style_tags: ['Reflective'], difficulty: 'Difficult', question_text: 'Which metric measures the directional dependence of an association rule and is infinity for a rule that always holds true without exceptions?', options: ['Lift', 'Confidence', 'Conviction', 'Support'], correct_answer: 'Conviction', explanation: 'Conviction compares the probability of X occurring without Y if they were independent to the actual frequency of incorrect predictions.' },
    { id: 'ap_m_d5', bloom_level: 'L4', learning_style_tags: ['Sequential'], difficulty: 'Difficult', question_text: 'If a database contains 10,000 transactions, item A appears in 2,000, and item B in 3,000, and {A, B} appears in 800. What is the Lift of A -> B?', options: ['1.33', '0.40', '0.08', '0.12'], correct_answer: '1.33', explanation: 'Support(A)=0.2, Support(B)=0.3, Support(A U B)=0.08. Lift = 0.08 / (0.2 * 0.3) = 0.08 / 0.06 = 1.33.' }
  ]
};

/**
 * Get a single roadmap mini-test question for a specific topic and difficulty
 */
export const getRoadmapQuestion = (
  topicId: string,
  difficulty: 'Easy' | 'Medium' | 'Difficult',
  excludeIds: string[] = []
): AdaptiveQuizQuestion | null => {
  const normalizedTopic = topicId.toLowerCase();
  const pool = MINI_QUIZ_POOL[normalizedTopic] || [];
  const filtered = pool.filter(q => q.difficulty === difficulty && !excludeIds.includes(q.id));
  
  if (filtered.length > 0) {
    return filtered[Math.floor(Math.random() * filtered.length)];
  }
  
  // Fallback if all are excluded: reset exclusion list and return any matching difficulty
  const anyOfDifficulty = pool.filter(q => q.difficulty === difficulty);
  if (anyOfDifficulty.length > 0) {
    return anyOfDifficulty[Math.floor(Math.random() * anyOfDifficulty.length)];
  }
  
  return null;
};

