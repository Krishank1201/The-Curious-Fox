
import { Subject } from './types';

export const COLORS = {
  primary: '#FF7E06',
  secondary: '#FFB100',
  white: '#FFFFFF',
  black: '#000000',
};

export const MASCOT_IMAGE = "https://images.unsplash.com/photo-1474511320723-9a56873867b5?auto=format&fit=crop&q=80&w=1000";

export const SUBJECTS: Subject[] = [
  {
    id: 'daa',
    name: 'Design & Analysis of Algorithms',
    credits: 4,
    icon: 'Binary',
    modules: [
      { id: 'daa-m1', name: 'Module 1: Introduction to Algorithms', order: 1 },
      { id: 'daa-m2', name: 'Module 2: Sorting and Searching', order: 2 },
      { id: 'daa-m3', name: 'Module 3: Dynamic Programming', order: 3 },
      { id: 'daa-m4', name: 'Module 4: Greedy Algorithms', order: 4 },
      { id: 'daa-m5', name: 'Module 5: NP-Hard Problems', order: 5 },
    ]
  },
  {
    id: 'aiml',
    name: 'Artificial Intelligence & Machine Learning',
    credits: 3,
    icon: 'Cpu',
    modules: [
      { id: 'aiml-m1', name: 'Module 1: Introduction to AIML', order: 1 },
      { id: 'aiml-m2', name: 'Module 2: Supervised Learning: Regression Models', order: 2 },
      { id: 'aiml-m3', name: 'Module 3: Supervised Learning: Classification Models', order: 3 },
      { id: 'aiml-m4', name: 'Module 4: Unsupervised Learning', order: 4, topics: [] },
      { id: 'aiml-m5', name: 'Module 5: Deep Learning', order: 5 },
    ]
  },
  {
    id: 'cn',
    name: 'Computer Networks',
    credits: 3,
    icon: 'Network',
    modules: []
  },
  {
    id: 'iot',
    name: 'Internet of Things',
    credits: 3,
    icon: 'Radio',
    modules: []
  },
  {
    id: 'calc',
    name: 'Calculus',
    credits: 2,
    icon: 'Calculator',
    modules: []
  }
];

export const AIML_MODULE_4_TOPICS = [
  {
    id: 'kmeans',
    name: 'K-Means Algorithm',
    overview: 'K-Means is a popular unsupervised learning algorithm used for clustering. It partitions data points into K clusters based on their proximity to the cluster centroids.',
    materials: [
      { id: 'km-guide', title: 'K-Means Complete Guide.pdf', type: 'pdf', isDownloaded: false, url: 'https://drive.google.com/file/d/1QCiwly3jNltKzbFK4EGK8CgORZmhAAFl/view?usp=drive_link' },
      { id: 'km-qbank', title: 'K-Means Question Bank.pdf', type: 'pdf', isDownloaded: false, url: 'https://drive.google.com/file/d/1wvUpoB3o7WlCWj-YoOBZMBk3pK1Cm1XR/view?usp=drive_link' },
      { id: 'km-coding', title: 'K-Means Coding Handout.pdf', type: 'pdf', isDownloaded: false, url: 'https://drive.google.com/file/d/1M925syxnblhavYWCt0hI2hrVInrzwCE4/view?usp=drive_link' }
    ],
    videoUrl: 'https://www.youtube.com/embed/4b5d3muPQmA',
    labVideoUrl: 'https://www.youtube.com/embed/EItlUEPCIzM',
    videos: [
      { id: 'km-b1', level: 'Beginner', title: 'K-Means Clustering Explained', url: 'https://www.youtube.com/watch?v=4b5d3muPQmA', duration: '8:30' },
      { id: 'km-b2', level: 'Beginner', title: 'Machine Learning Tutorial: K-Means', url: 'https://www.youtube.com/watch?v=YEwt6BJROug', duration: '24:33' },
      { id: 'km-b3', level: 'Beginner', title: 'K-Means Clustering Algorithm Basics', url: 'https://www.youtube.com/watch?v=5FpsGnkbEpM', duration: '7:50' },
      { id: 'km-b4', level: 'Beginner', title: 'Intuitive K-Means Guide', url: 'https://www.youtube.com/watch?v=_aWzGGNrcic', duration: '7:35' },
      { id: 'km-i1', level: 'Intermediate', title: 'Selecting K: The Elbow Method', url: 'https://www.youtube.com/watch?v=hBHoEbZohI0', duration: '14:58' },
      { id: 'km-i2', level: 'Intermediate', title: 'Implementation of K-Means', url: 'https://www.youtube.com/watch?v=iNlZ3IU5Ffw', duration: '19:20' },
      { id: 'km-i3', level: 'Intermediate', title: 'K-Means Python Walkthrough', url: 'https://www.youtube.com/watch?v=EItlUEPCIzM', duration: '~20 min' },
      { id: 'km-i4', level: 'Intermediate', title: 'Advanced Clustering Logic', url: 'https://www.youtube.com/watch?v=lX-3nGHDhQg', duration: '~25 min' },
      { id: 'km-e1', level: 'Expert', title: 'Convergence Proofs in Clustering', url: 'https://www.youtube.com/watch?v=6UF5Ysk_2gk', duration: '~20 min' },
      { id: 'km-e2', level: 'Expert', title: 'Optimization & K-Means++', url: 'https://www.youtube.com/watch?v=5w5iUbTlpMQ', duration: '~25 min' },
      { id: 'km-e3', level: 'Expert', title: 'K-Means Mastery Playlist', url: 'https://www.youtube.com/playlist?list=PLKnIA16_RmvbA_hYXlRgdCg9bn8ZQK2z9', duration: 'Playlist' },
      { id: 'km-e4', level: 'Expert', title: 'Mathematical Foundations of K-Means', url: 'https://www.youtube.com/watch?v=xur7VHA2rn8', duration: '~15 min' }
    ],
    quiz: [
      {
        id: 'km_quiz_1',
        question: 'What is the main goal of K-Means clustering?',
        options: ['Maximize inter-cluster distance', 'Minimize within-cluster sum of squares', 'Reduce the number of features', 'Improve training accuracy'],
        correctAnswer: 1,
        solution: 'K-Means seeks to minimize the within-cluster sum of squares, also known as inertia.'
      },
      {
        id: 'km_quiz_2',
        question: 'Which method helps select the optimal number of clusters?',
        options: ['Cross-validation', 'Elbow method', 'Support vector', 'Gradient descent'],
        correctAnswer: 1,
        solution: 'The Elbow method examines the change in inertia as K increases to find an elbow point.'
      },
      {
        id: 'km_quiz_3',
        question: 'K-Means is best suited for datasets with:',
        options: ['Clear spherical clusters', 'High-dimensional sparse vectors', 'Sequential time-series', 'Text classification labels'],
        correctAnswer: 0,
        solution: 'K-Means performs best when clusters are roughly spherical and equally sized.'
      },
      {
        id: 'km_quiz_4',
        question: 'What does convergence in K-Means mean?',
        options: ['Centroids stop moving', 'The data is normalized', 'The number of clusters changes', 'All points become outliers'],
        correctAnswer: 0,
        solution: 'Convergence occurs when repeated iterations no longer change cluster assignments or centroid positions.'
      },
      {
        id: 'km_quiz_5',
        question: 'Which initialization approach reduces poor cluster placement?',
        options: ['Random sampling', 'K-Means++', 'Linear scaling', 'PCA initialization'],
        correctAnswer: 1,
        solution: 'K-Means++ spreads initial centroids to improve convergence and reduce poor setups.'
      }
    ],
    questionBank: {
      mcqs: [
        {
          id: 'km_mcq_1',
          question: 'What is the primary objective of K-Means clustering?',
          options: ['Minimize variance between clusters', 'Minimize within-cluster sum of squares (WCSS)', 'Maximize distance between data points', 'Reduce dimensionality'],
          correctAnswer: 1,
          solution: 'K-Means minimizes the Within-Cluster Sum of Squares (WCSS), also known as Inertia: Σ||x - c_i||² for all points x in cluster i.'
        },
        {
          id: 'km_mcq_2',
          question: 'Which initialization method prevents poor cluster formation?',
          options: ['Random initialization', 'K-Means++', 'Linear initialization', 'Gaussian initialization'],
          correctAnswer: 1,
          solution: 'K-Means++ spreads initial centroids far apart, reducing the probability of poor local minima and speeding up convergence.'
        },
        {
          id: 'km_mcq_3',
          question: 'What is the time complexity of K-Means for one iteration?',
          options: ['O(n)', 'O(nk)', 'O(n*k*d)', 'O(n²)'],
          correctAnswer: 2,
          solution: 'Per iteration: n points × k clusters × d dimensions. Total complexity for multiple iterations: O(t*n*k*d) where t is iterations.'
        },
        {
          id: 'km_mcq_4',
          question: 'When should you use the Elbow Method?',
          options: ['To determine cluster quality', 'To find the optimal K value', 'To normalize data', 'To detect outliers'],
          correctAnswer: 1,
          solution: 'The Elbow Method plots WCSS vs K and identifies the "elbow" point where WCSS reduction diminishes.'
        },
        {
          id: 'km_mcq_5',
          question: 'Which distance metric is most commonly used in K-Means?',
          options: ['Manhattan distance', 'Euclidean distance', 'Cosine distance', 'Hamming distance'],
          correctAnswer: 1,
          solution: 'Euclidean distance (L2 norm) is the standard default, measuring straight-line distance in geometric space.'
        },
        {
          id: 'km_mcq_6',
          question: 'What does convergence in K-Means mean?',
          options: ['All points reach the centroid', 'Centroid positions stop changing significantly', 'The algorithm reaches 100% accuracy', 'All clusters have equal size'],
          correctAnswer: 1,
          solution: 'Convergence occurs when centroid positions stabilize across iterations, indicating the algorithm has found a local minimum.'
        },
        {
          id: 'km_mcq_7',
          question: 'K-Means assumes clusters are primarily:',
          options: ['Linear', 'Star-shaped', 'Spherical with similar sizes', 'Elongated'],
          correctAnswer: 2,
          solution: 'K-Means works best with roughly spherical clusters of similar density and size due to its Euclidean distance assumption.'
        },
        {
          id: 'km_mcq_8',
          question: 'What is a disadvantage of K-Means?',
          options: ['It always finds the global optimum', 'It is deterministic', 'It converges too slowly', 'It may converge to local minima'],
          correctAnswer: 3,
          solution: 'K-Means can get stuck in local optima depending on initialization; multiple runs with different seeds are recommended.'
        },
        {
          id: 'km_mcq_9',
          question: 'Why is data normalization important before K-Means?',
          options: ['To remove noise', 'To prevent features with larger scales from dominating', 'To increase cluster count', 'To automatically determine K'],
          correctAnswer: 1,
          solution: 'Normalization (StandardScaler or MinMaxScaler) ensures features with larger ranges do not disproportionately influence distance calculations.'
        },
        {
          id: 'km_mcq_10',
          question: 'What is K-Means++?',
          options: ['A faster version of K-Means', 'An improved initialization method that spreads centroids', 'A supervised variant', 'A method for finding K'],
          correctAnswer: 1,
          solution: 'K-Means++ is an initialization technique that probabilistically selects initial centroids far from each other, improving convergence quality.'
        }
      ],
      fillBlanks: [
        { id: 'km_fb_1', question: 'The _____ is the mean position of all points in a cluster.', answer: 'centroid' },
        { id: 'km_fb_2', question: 'The _____ method helps in finding the optimal value of K.', answer: 'Elbow' },
        { id: 'km_fb_3', question: 'Within-Cluster Sum of Squares is also known as _____.', answer: 'Inertia' },
        { id: 'km_fb_4', question: 'K-Means is an _____ learning algorithm because it works on unlabeled data.', answer: 'unsupervised' },
        { id: 'km_fb_5', question: 'The _____ principle states that K-Means will not always find the global optimum.', answer: 'local optimum' },
        { id: 'km_fb_6', question: 'In K-Means, points are assigned to the nearest _____ using Euclidean distance.', answer: 'centroid' },
        { id: 'km_fb_7', question: 'The _____ method selects initial centroids probabilistically to improve results.', answer: 'K-Means++' },
        { id: 'km_fb_8', question: 'Data should be _____ before applying K-Means to prevent scale bias.', answer: 'normalized' }
      ],
      matchFollowing: [
        { id: 'km_mf_1', term: 'WCSS', definition: 'Within-Cluster Sum of Squares; measure of cluster compactness', answer: 'WCSS' },
        { id: 'km_mf_2', term: 'Centroid', definition: 'Center point of a cluster calculated as mean of all points', answer: 'Centroid' },
        { id: 'km_mf_3', term: 'K', definition: 'Number of clusters to form', answer: 'K' },
        { id: 'km_mf_4', term: 'Elbow Method', definition: 'Technique to find optimal K by plotting WCSS vs K', answer: 'Elbow Method' },
        { id: 'km_mf_5', term: 'Inertia', definition: 'Sum of squared distances to nearest centroid', answer: 'Inertia' },
        { id: 'km_mf_6', term: 'Silhouette Score', definition: 'Metric measuring how similar points are to their cluster vs other clusters', answer: 'Silhouette Score' },
        { id: 'km_mf_7', term: 'Davies-Bouldin Index', definition: 'Average similarity between cluster and its most similar cluster', answer: 'Davies-Bouldin Index' },
        { id: 'km_mf_8', term: 'Initialization', definition: 'Selection of starting centroid positions', answer: 'Initialization' }
      ],
      trueFalse: [
        { id: 'km_tf_1', question: 'K-Means is a supervised learning algorithm.', answer: false, explanation: 'K-Means is unsupervised; it works on unlabeled data without predefined target values.' },
        { id: 'km_tf_2', question: 'K-Means always finds the global optimum.', answer: false, explanation: 'K-Means may converge to local optima; results depend on initialization and random seed.' },
        { id: 'km_tf_3', question: 'Data normalization is mandatory before K-Means.', answer: true, explanation: 'Normalization prevents features with large scales from dominating distance calculations.' },
        { id: 'km_tf_4', question: 'K-Means converges in exactly 3 iterations.', answer: false, explanation: 'Convergence time varies based on data and initialization; no fixed iteration count.' },
        { id: 'km_tf_5', question: 'K-Means++ is guaranteed to find the optimal solution.', answer: false, explanation: 'K-Means++ improves initialization but does not guarantee global optimality.' },
        { id: 'km_tf_6', question: 'The Elbow Method is always accurate for determining K.', answer: false, explanation: 'The elbow point can be subjective; domain knowledge and other metrics help.' },
        { id: 'km_tf_7', question: 'K-Means works well with elongated and non-convex clusters.', answer: false, explanation: 'K-Means assumes roughly spherical clusters; DBSCAN is better for complex shapes.' },
        { id: 'km_tf_8', question: 'Increasing K always decreases WCSS.', answer: true, explanation: 'More clusters reduce WCSS; finding the balance is the goal of the Elbow Method.' }
      ],
      shortAnswers: [
        { 
          id: 'km_sa_1', 
          question: 'What is Inertia in K-Means?', 
          answer: 'Inertia (WCSS) is the sum of squared distances between each point and its nearest cluster centroid, measuring cluster compactness.' 
        },
        { 
          id: 'km_sa_2', 
          question: 'Why does K-Means sometimes produce different results on multiple runs?', 
          answer: 'Different random initializations of centroids can lead to different local optima. Use K-Means++ or multiple runs with different seeds.' 
        },
        { 
          id: 'km_sa_3', 
          question: 'What is the role of the Silhouette Score?', 
          answer: 'The Silhouette Score measures how similar points are to their assigned cluster compared to other clusters, ranging from -1 to 1.' 
        },
        { 
          id: 'km_sa_4', 
          question: 'How does the Elbow Method help select K?', 
          answer: 'It plots WCSS against K and identifies the "elbow" point where WCSS reduction diminishes, suggesting the optimal K.' 
        },
        { 
          id: 'km_sa_5', 
          question: 'What is K-Means++?', 
          answer: 'K-Means++ is an initialization technique that spreads initial centroids probabilistically far apart to improve convergence quality and reduce local minima risk.' 
        }
      ],
      longAnswers: [
        { 
          id: 'km_la_1', 
          question: 'Explain the K-Means algorithm step by step with computational details.', 
          answer: '1) Choose K: Decide number of clusters. 2) Initialize: Select K random centroids or use K-Means++. 3) Assign: For each point, calculate Euclidean distance to all centroids; assign to nearest. 4) Update: Recalculate centroids as mean of all points in cluster. 5) Check convergence: Stop if centroids do not move significantly; otherwise repeat steps 3-4. WCSS decreases monotonically with each iteration.' 
        },
        { 
          id: 'km_la_2', 
          question: 'Discuss advantages and disadvantages of K-Means.', 
          answer: 'Advantages: Fast (O(nkd) per iteration), simple to implement, scalable to large datasets, works well with spherical clusters. Disadvantages: Requires pre-specifying K, sensitive to initialization, assumes equally-sized spherical clusters, cannot handle non-convex shapes, treats outliers as regular points, converges to local optima.' 
        },
        { 
          id: 'km_la_3', 
          question: 'Compare K-Means with DBSCAN clustering.', 
          answer: 'K-Means: Partitions all points into K clusters, requires K specification, assumes spherical shapes, O(nkd) complexity. DBSCAN: Density-based, discovers clusters of arbitrary shape, identifies outliers as noise, does not require K, O(n log n) complexity. Use K-Means for globular clusters; use DBSCAN for arbitrary shapes.' 
        },
        { 
          id: 'km_la_4', 
          question: 'How do you evaluate K-Means clustering quality?', 
          answer: 'Metrics: 1) Inertia/WCSS - lower is better (but biased toward larger K). 2) Silhouette Score: ranges [-1,1]; >0.5 considered good. 3) Davies-Bouldin Index: lower is better. 4) Calinski-Harabasz Index: higher is better. Use multiple metrics and visualize results for comprehensive evaluation.' 
        },
        { 
          id: 'km_la_5', 
          question: 'What preprocessing steps are necessary before K-Means?', 
          answer: 'Handle missing values (imputation), remove or treat outliers (though K-Means is not robust to them), normalize features (StandardScaler or MinMaxScaler) to prevent scale bias, optionally apply dimensionality reduction (PCA) for high-dimensional data, encode categorical variables if necessary.' 
        }
      ],
      numerical: [
        { 
          id: 'km_num_1', 
          question: 'Calculate the centroid for points A(2,3), B(4,5), C(6,7).', 
          solution: 'Centroid = ((2+4+6)/3, (3+5+7)/3) = (4, 5)' 
        },
        { 
          id: 'km_num_2', 
          question: 'Compute Euclidean distance from point P(1,1) to centroid C(4,5).', 
          solution: 'd = √[(4-1)² + (5-1)²] = √[9 + 16] = √25 = 5' 
        },
        { 
          id: 'km_num_3', 
          question: 'Calculate WCSS for cluster with points (0,0), (1,1), (2,2) and centroid (1,1).', 
          solution: 'WCSS = (0-1)² + (0-1)² + (1-1)² + (1-1)² + (2-1)² + (2-1)² = 1+1+0+0+1+1 = 4' 
        },
        { 
          id: 'km_num_4', 
          question: 'If dataset has 1000 points, 5 features, and converges in 10 iterations with K=3, calculate total operations.', 
          solution: 'Total operations ≈ 10 iterations × 1000 points × 3 clusters × 5 features = 150,000 operations' 
        }
      ],
      scenarios: [
        { 
          id: 'km_sc_1', 
          title: 'Customer Segmentation in E-commerce', 
          context: 'A retail company wants to segment customers by purchase behavior (spending, frequency, recency).', 
          tasks: ['Determine optimal K', 'Normalize features to prevent spending from dominating', 'Evaluate cluster quality'], 
          solution: 'Collect 10,000 customer records with 3 features. Normalize using StandardScaler. Plot Elbow curve for K=2 to 10; identify elbow at K=4. Use Silhouette analysis confirming K=4. Result: High-value, Medium-value, Low-value, Inactive customers.' 
        },
        { 
          id: 'km_sc_2', 
          title: 'Image Compression via Pixel Clustering', 
          context: 'Large high-resolution image with millions of pixels; need to reduce colors while preserving visual quality.', 
          tasks: ['Represent each pixel as RGB point', 'Apply K-Means', 'Reconstruct image'], 
          solution: 'Treat each pixel as (R,G,B) coordinate. Apply K-Means with K=256 (or fewer). Replace each pixel color with its cluster centroid. Result: Compressed image with fewer distinct colors maintaining visual appearance.' 
        }
      ]
    }
  },
  {
    id: 'pca',
    name: 'Principal Component Analysis (PCA)',
    overview: 'PCA is a dimensionality reduction technique that transforms large sets of variables into smaller ones that still contain most of the information in the original set.',
    materials: [
      { id: 'pca-guide', title: 'PCA Complete Guide.pdf', type: 'pdf', isDownloaded: false, url: 'https://drive.google.com/file/d/17wIsWMlgbCWWMGXS_AltTjTGiokg4ahm/view?usp=drive_link' },
      { id: 'pca-qbank', title: 'PCA Question Bank.pdf', type: 'pdf', isDownloaded: false, url: 'https://drive.google.com/file/d/1n6V7fRMvku32gYZdfHA-O1Wkn_LW0z8m/view?usp=drive_link' },
      { id: 'pca-coding', title: 'PCA Coding Handout.pdf', type: 'pdf', isDownloaded: false, url: 'https://drive.google.com/file/d/1-Pk_T2AwCXWKBqshSgbZJLEflZqbdgW3/view?usp=drive_link' }
    ],
    videoUrl: 'https://www.youtube.com/embed/FgakZw6K1QQ',
    labVideoUrl: 'https://www.youtube.com/embed/8ql0S4pS-pQ',
    videos: [
      { id: 'pca-b1', level: 'Beginner', title: 'StatQuest: PCA Step-by-Step', url: 'https://www.youtube.com/watch?v=FgakZw6K1QQ', duration: '21:52' },
      { id: 'pca-b2', level: 'Beginner', title: 'PCA Simplified for Beginners | Scaler', url: 'https://www.youtube.com/watch?v=BsJJXQ10ayM', duration: '15:00' },
      { id: 'pca-b3', level: 'Beginner', title: 'Principal Component Analysis (PCA) Intro', url: 'https://www.youtube.com/watch?v=FD4DeN81ODY', duration: '1:30' },
      { id: 'pca-b4', level: 'Beginner', title: 'PCA Explained: Simplify Complex Data', url: 'https://www.youtube.com/watch?v=ZgyY3JuGQY8', duration: '10:00' },
      { id: 'pca-b5', level: 'Beginner', title: 'PCA with Statistics Globe', url: 'https://www.youtube.com/watch?v=SyeM88joPAA', duration: '10:00' },
      { id: 'pca-i1', level: 'Intermediate', title: 'PCA – Steve Brunton', url: 'https://www.youtube.com/watch?v=fkf4IBRSeEc', duration: '20:00' },
      { id: 'pca-i2', level: 'Intermediate', title: 'Lec-46: PCA Explained | Machine Learning', url: 'https://www.youtube.com/watch?v=Dv-Kk7PDEas', duration: '25:00' },
      { id: 'pca-i3', level: 'Intermediate', title: 'PCA: Part 1 | Step by Step', url: 'https://www.youtube.com/watch?v=gnFh__0Rw70', duration: '15:00' },
      { id: 'pca-i4', level: 'Intermediate', title: 'Lec-30 PCA – NPTEL IIT Kharagpur', url: 'https://www.youtube.com/watch?v=hkCT-6KJAK0', duration: '50:00' },
      { id: 'pca-i5', level: 'Intermediate', title: 'PCA (The Math) : Concepts', url: 'https://www.youtube.com/watch?v=dhK8nbtii6I', duration: '15:00' },
      { id: 'pca-e1', level: 'Expert', title: 'PCA – MIT 18.650 (Part 1)', url: 'https://www.youtube.com/watch?v=WW3ZJHPwvyg', duration: '50:00' },
      { id: 'pca-e2', level: 'Expert', title: 'PCA – MIT 18.650 (Part 2)', url: 'https://www.youtube.com/watch?v=a1ZCeFpeW0o', duration: '50:00' },
      { id: 'pca-e3', level: 'Expert', title: '08b ML: Principal Component Analysis', url: 'https://www.youtube.com/watch?v=-to3JXiane9Y', duration: '60:00' },
      { id: 'pca-e4', level: 'Expert', title: 'PCA from Scratch', url: 'https://www.youtube.com/watch?v=y9zS7Xm0iEU', duration: '20:00' },
      { id: 'pca-e5', level: 'Expert', title: 'Advanced PCA', url: 'https://www.youtube.com/watch?v=fxheSA7aQw4', duration: '45:00' }
    ],
    quiz: [
      {
        id: 'pca_quiz_1',
        question: 'What is the primary objective of PCA?',
        options: ['Predict labels', 'Reduce dimensions while preserving variance', 'Cluster samples', 'Increase feature count'],
        correctAnswer: 1,
        solution: 'PCA reduces dimensionality while preserving as much variance as possible.'
      },
      {
        id: 'pca_quiz_2',
        question: 'Why should data be centered before PCA?',
        options: ['To remove all negative values', 'To ensure the first component passes through the mean', 'To make the data sparse', 'To normalize labels'],
        correctAnswer: 1,
        solution: 'Centering aligns the data so the first principal component captures variance around the mean.'
      },
      {
        id: 'pca_quiz_3',
        question: 'Eigenvalues in PCA represent:',
        options: ['Feature weights', 'Amount of explained variance', 'Classification accuracy', 'Distance between classes'],
        correctAnswer: 1,
        solution: 'Eigenvalues show how much variance each principal component explains.'
      },
      {
        id: 'pca_quiz_4',
        question: 'How many meaningful principal components can you form from 30 features and 100 samples?',
        options: ['30', '99', '100', '61'],
        correctAnswer: 0,
        solution: 'The maximum meaningful PCs is min(n-1, p) = min(99, 30) = 30.'
      },
      {
        id: 'pca_quiz_5',
        question: 'What does orthogonal mean for principal components?',
        options: ['Parallel', 'Perpendicular', 'Equal length', 'Same direction'],
        correctAnswer: 1,
        solution: 'Orthogonal means the principal components are independent and perpendicular to each other.'
      }
    ],
    questionBank: {
      mcqs: [
        { 
          id: 'pca_mcq_1', 
          question: 'What does PCA stand for?', 
          options: ['Primary Component Assessment', 'Principal Component Analysis', 'Pattern Correlation Algorithm', 'Predictive Classification Approach'], 
          correctAnswer: 1, 
          solution: 'PCA is the acronym for Principal Component Analysis, a dimensionality reduction technique.' 
        },
        { 
          id: 'pca_mcq_2', 
          question: 'What is the primary goal of PCA?', 
          options: ['Predict target variables', 'Increase features', 'Reduce dimensionality while preserving variance', 'Improve clustering accuracy'], 
          correctAnswer: 2, 
          solution: 'PCA transforms data into fewer dimensions while retaining maximum variance and information.' 
        },
        { 
          id: 'pca_mcq_3', 
          question: 'Why must data be centered before PCA?', 
          options: ['To remove all negative values', 'To ensure the first component passes through the mean (origin)', 'To handle categorical features', 'To normalize scale'], 
          correctAnswer: 1, 
          solution: 'Centering (subtracting mean) ensures the covariance matrix is computed correctly and components pass through the data centroid.' 
        },
        { 
          id: 'pca_mcq_4', 
          question: 'What does an eigenvalue represent in PCA?', 
          options: ['Direction of the principal component', 'Amount of variance captured by a component', 'Correlation coefficient', 'Number of samples'], 
          correctAnswer: 1, 
          solution: 'Eigenvalues quantify how much variance each principal component captures; larger eigenvalues = more important components.' 
        },
        { 
          id: 'pca_mcq_5', 
          question: 'What does "orthogonal" mean for principal components?', 
          options: ['Parallel to each other', 'Perpendicular (at 90°) to each other', 'Equal in length', 'Same direction'], 
          correctAnswer: 1, 
          solution: 'Orthogonal means components are at right angles, ensuring they capture independent variance patterns.' 
        },
        { 
          id: 'pca_mcq_6', 
          question: 'What is the maximum number of meaningful PCs from 50 features and 200 samples?', 
          options: ['50', '49', '199', '200'], 
          correctAnswer: 2, 
          solution: 'Max meaningful PCs = min(n-1, p) = min(199, 50) = 50. However, usually limited by samples: min(200-1, 50) = 50.' 
        },
        { 
          id: 'pca_mcq_7', 
          question: 'Which plot helps determine the optimal number of PCs to retain?', 
          options: ['Scatter plot', 'Scree plot', 'Bar chart', 'Histogram'], 
          correctAnswer: 1, 
          solution: 'A scree plot displays eigenvalues vs PC number; the "elbow" suggests how many PCs to retain.' 
        },
        { 
          id: 'pca_mcq_8', 
          question: 'What percentage of variance should typically be retained?', 
          options: ['50%', '75%', '85-95%', '100%'], 
          correctAnswer: 2, 
          solution: 'Retaining 85-95% of variance is a common threshold, balancing information preservation and dimensionality reduction.' 
        },
        { 
          id: 'pca_mcq_9', 
          question: 'Is PCA a supervised or unsupervised learning technique?', 
          options: ['Supervised', 'Unsupervised', 'Semi-supervised', 'Reinforcement learning'], 
          correctAnswer: 1, 
          solution: 'PCA is unsupervised; it does not use target labels to find components.' 
        },
        { 
          id: 'pca_mcq_10', 
          question: 'What is Kernel PCA used for?', 
          options: ['Increasing speed', 'Capturing non-linear relationships', 'Supervised classification', 'Removing outliers'], 
          correctAnswer: 1, 
          solution: 'Kernel PCA applies kernel trick to handle non-linear patterns that linear PCA cannot capture.' 
        }
      ],
      fillBlanks: [
        { 
          id: 'pca_fb_1', 
          question: 'A _____ plot shows eigenvalues vs component number to help choose K.', 
          answer: 'scree' 
        },
        { 
          id: 'pca_fb_2', 
          question: 'Principal components are _____ to each other, capturing independent patterns.', 
          answer: 'orthogonal' 
        },
        { 
          id: 'pca_fb_3', 
          question: 'Before PCA, data should be _____ (mean = 0, standard deviation = 1).', 
          answer: 'standardized/scaled' 
        },
        { 
          id: 'pca_fb_4', 
          question: 'PCA creates new features as linear _____ of original features.', 
          answer: 'combinations' 
        },
        { 
          id: 'pca_fb_5', 
          question: 'The _____ matrix is the core computation in PCA.', 
          answer: 'covariance' 
        },
        { 
          id: 'pca_fb_6', 
          question: '_____ are the square roots of eigenvalues and represent variance proportions.', 
          answer: 'Singular values' 
        },
        { 
          id: 'pca_fb_7', 
          question: 'The transformation matrix in PCA is formed by arranging _____ as columns.', 
          answer: 'eigenvectors' 
        },
        { 
          id: 'pca_fb_8', 
          question: '_____ PCA extends PCA to capture non-linear relationships using kernel functions.', 
          answer: 'Kernel' 
        }
      ],
      matchFollowing: [
        { 
          id: 'pca_mf_1', 
          term: 'Eigenvalue', 
          definition: 'Represents amount of variance captured by each PC',
          answer: 'Eigenvalue'
        },
        { 
          id: 'pca_mf_2', 
          term: 'Eigenvector', 
          definition: 'Direction vector of each principal component',
          answer: 'Eigenvector'
        },
        { 
          id: 'pca_mf_3', 
          term: 'Scree Plot', 
          definition: 'Graph used for selecting optimal number of components',
          answer: 'Scree Plot'
        },
        { 
          id: 'pca_mf_4', 
          term: 'Loadings', 
          definition: 'Correlations between original features and PCs',
          answer: 'Loadings'
        },
        { 
          id: 'pca_mf_5', 
          term: 'Explained Variance Ratio', 
          definition: 'Proportion of total variance explained by each PC',
          answer: 'Explained Variance Ratio'
        },
        { 
          id: 'pca_mf_6', 
          term: 'Dimensionality Reduction', 
          definition: 'Process of reducing number of features',
          answer: 'Dimensionality Reduction'
        },
        { 
          id: 'pca_mf_7', 
          term: 'Covariance Matrix', 
          definition: 'Matrix showing covariances between all feature pairs',
          answer: 'Covariance Matrix'
        },
        { 
          id: 'pca_mf_8', 
          term: 'Curse of Dimensionality', 
          definition: 'Problems arising from high-dimensional sparse data',
          answer: 'Curse of Dimensionality'
        }
      ],
      trueFalse: [
        { 
          id: 'pca_tf_1', 
          question: 'PCA requires data to be centered (mean=0) before application.', 
          answer: true, 
          explanation: 'Centering is mandatory; it aligns data so the first PC passes through the centroid.' 
        },
        { 
          id: 'pca_tf_2', 
          question: 'PCA is a feature selection technique.', 
          answer: false, 
          explanation: 'PCA is feature extraction; it creates new latent features as linear combinations of originals.' 
        },
        { 
          id: 'pca_tf_3', 
          question: 'Kernel PCA can capture non-linear patterns.', 
          answer: true, 
          explanation: 'Kernel PCA uses kernel functions to handle non-linear relationships.' 
        },
        { 
          id: 'pca_tf_4', 
          question: 'All eigenvalues in PCA are equally important.', 
          answer: false, 
          explanation: 'Eigenvalues indicate variance; larger eigenvalues correspond to more important components.' 
        },
        { 
          id: 'pca_tf_5', 
          question: 'PCA preserves 100% of information when k = min(n,p).', 
          answer: true, 
          explanation: 'When using all possible components, total variance remains equal to original variance.' 
        },
        { 
          id: 'pca_tf_6', 
          question: 'PCA works well for categorical data directly.', 
          answer: false, 
          explanation: 'PCA requires numeric data; categorical variables must be encoded first.' 
        },
        { 
          id: 'pca_tf_7', 
          question: 'Standardization is always necessary before PCA.', 
          answer: true, 
          explanation: 'Standardization prevents features with larger scales from dominating variance calculations.' 
        }
      ],
      shortAnswers: [
        { 
          id: 'pca_sa_1', 
          question: 'What is the "Curse of Dimensionality"?', 
          answer: 'The phenomenon where high-dimensional data becomes sparse, computational complexity increases exponentially, and models struggle due to insufficient data density relative to feature space volume.' 
        },
        { 
          id: 'pca_sa_2', 
          question: 'Why is standardization important before PCA?', 
          answer: 'Standardization ensures features with larger scales (ranges) do not disproportionately dominate variance calculations and eigenvalue decomposition.' 
        },
        { 
          id: 'pca_sa_3', 
          question: 'How do you choose the number of PCs to retain?', 
          answer: 'Plot eigenvalues (scree plot), look for the elbow, or use the criterion of retaining 85-95% cumulative explained variance.' 
        },
        { 
          id: 'pca_sa_4', 
          question: 'What is the relationship between eigenvalues and variance?', 
          answer: 'Eigenvalues represent variances along the directions of eigenvectors; they indicate how much variance each PC captures.' 
        },
        { 
          id: 'pca_sa_5', 
          question: 'What are loadings in PCA?', 
          answer: 'Loadings are correlations between original features and principal components, showing each feature contribution to each PC.' 
        }
      ],
      longAnswers: [
        { 
          id: 'pca_la_1', 
          question: 'Compare PCA and Linear Discriminant Analysis (LDA).', 
          answer: 'PCA: Unsupervised, maximizes variance in data, finds principal directions. LDA: Supervised, maximizes class separability, requires target labels. PCA used for dimensionality reduction; LDA for classification. PCA maximizes overall variance; LDA maximizes between-class variance relative to within-class variance.' 
        },
        { 
          id: 'pca_la_2', 
          question: 'Describe the complete PCA pipeline with all steps.', 
          answer: '1) Handle missing values (imputation). 2) Standardize/scale features (StandardScaler). 3) Compute covariance matrix from data. 4) Perform eigen decomposition. 5) Sort eigenvectors by eigenvalues (descending). 6) Select top k eigenvectors. 7) Project data onto new k-dimensional space. 8) Evaluate explained variance ratio.' 
        },
        { 
          id: 'pca_la_3', 
          question: 'How does PCA help with the curse of dimensionality? Explain with an example.', 
          answer: 'High dimensions cause: (1) Sparse data - distance metrics become meaningless; (2) Increased computational complexity; (3) Overfitting risk. PCA example: 100 features → retain top 20 PCs explaining 90% variance. Result: Faster algorithms, better generalization, reduced storage, visualization possible.' 
        },
        { 
          id: 'pca_la_4', 
          question: 'Explain the mathematical steps of PCA.', 
          answer: '1) Center data: X_centered = X - mean(X). 2) Compute covariance: Cov = (X_centered^T × X_centered) / (n-1). 3) Eigen decomposition: Cov = U × Λ × U^T. 4) Sort eigenvalues λ in descending order. 5) Select top k eigenvectors (U_k). 6) Transform: PC = X_centered × U_k. Result: k new features with maximum variance.' 
        },
        { 
          id: 'pca_la_5', 
          question: 'What are the advantages and limitations of PCA?', 
          answer: 'Advantages: Reduces dimensionality, removes multicollinearity, improves visualization, speeds up algorithms. Limitations: Components are linear combinations (hard to interpret), requires standardization, sensitive to outliers, not suitable for categorical data, loses information (even with 95% variance retained, 5% is lost).' 
        }
      ],
      numerical: [
        { 
          id: 'pca_num_1', 
          question: 'If PC1 explains 65% and PC2 explains 25%, what is the cumulative explained variance?', 
          solution: '65% + 25% = 90% cumulative variance' 
        },
        { 
          id: 'pca_num_2', 
          question: 'With 100 samples and 30 features, calculate max number of meaningful PCs.', 
          solution: 'max PCs = min(n-1, p) = min(99, 30) = 30' 
        },
        { 
          id: 'pca_num_3', 
          question: 'If total variance = 100 and PC1_variance = 60, PC2_variance = 25, what is variance in PC3 and beyond?', 
          solution: 'Remaining variance = 100 - 60 - 25 = 15' 
        },
        { 
          id: 'pca_num_4', 
          question: 'If data has 5 dimensions, how many unique eigenvectors can PCA produce?', 
          solution: 'At most 5 eigenvectors (one per dimension or fewer if n<p)' 
        }
      ],
      scenarios: [
        { 
          id: 'pca_sc_1', 
          title: 'Image Compression and Reconstruction', 
          context: 'Reducing pixel dimensions while maintaining visual quality in face recognition datasets.', 
          tasks: ['Apply PCA to 28×28 pixel images', 'Determine optimal k for 95% variance', 'Reconstruct and evaluate quality'], 
          solution: '784 pixel features → PCA finds k≈100 components for 95% variance. Store 100 coefficients instead of 784 pixels (87% compression). Reconstruct by PC × eigenvectors. Trade-off: Small quality loss for significant storage savings.' 
        },
        { 
          id: 'pca_sc_2', 
          title: 'Gene Expression Analysis', 
          context: 'Thousands of genes measured across hundreds of samples; need to identify patterns and reduce noise.', 
          tasks: ['Identify most variable genes', 'Cluster samples using top PCs', 'Visualize in 2D'], 
          solution: '20,000 genes → Apply PCA → Retain 95% variance (≈500 PCs). Visualize top 2 PCs: separate cancer types. Identify genes with high loadings for each PC (key biological factors).' 
        }
      ]
    }
  },
  {
    id: 'apriori',
    name: 'Apriori Algorithm',
    overview: 'Apriori is used for frequent itemset mining and association rule learning over transactional databases.',
    materials: [
      { id: 'ap-guide', title: 'Apriori Complete Guide.pdf', type: 'pdf', isDownloaded: false, url: 'https://drive.google.com/file/d/1CknDNQUlZbSL1gCvKnZ7zUvNey3_JcCS/view?usp=drive_link' },
      { id: 'ap-qbank', title: 'Apriori Question Bank.pdf', type: 'pdf', isDownloaded: false, url: 'https://drive.google.com/file/d/15EYuISHtTRWOChOw0bawKulrtbluCMSq/view?usp=drive_link' },
      { id: 'ap-coding', title: 'Apriori Coding Handout.pdf', type: 'pdf', isDownloaded: false, url: 'https://drive.google.com/file/d/17r-tcn_PQeYeyYLhe7gjv3yblNUTtNYj/view?usp=drive_link' }
    ],
    videoUrl: 'https://www.youtube.com/embed/WGlMlS_Yydk',
    labVideoUrl: 'https://www.youtube.com/embed/guVvtZ7ZClw',
    videos: [
      { id: 'ap-b1', level: 'Beginner', title: 'Apriori Algorithm Tutorial | Edureka', url: 'https://www.youtube.com/watch?v=e6bq7cSjMIg', duration: '20:00' },
      { id: 'ap-b2', level: 'Beginner', title: 'Apriori (Associated Learning) - Fun & Easy', url: 'https://www.youtube.com/watch?v=WGlMlS_Yydk', duration: '11:27' },
      { id: 'ap-b3', level: 'Beginner', title: 'Apriori Explained | Edureka', url: 'https://www.youtube.com/watch?v=guVvtZ7ZClw', duration: '15:00' },
      { id: 'ap-b4', level: 'Beginner', title: 'Apriori Algorithm (Numerical Example)', url: 'https://www.youtube.com/watch?v=hBJ21-fR_xA', duration: '20:00' },
      { id: 'ap-b5', level: 'Beginner', title: 'Association Rule Mining | Simplilearn', url: 'https://www.youtube.com/watch?v=wryiEKQ0XhQ', duration: '26:35' },
      { id: 'ap-i1', level: 'Intermediate', title: 'Lecture 5 Apriori algorithm', url: 'https://www.youtube.com/watch?v=hEQkqpmtx-Y', duration: '30:00' },
      { id: 'ap-i2', level: 'Intermediate', title: 'L42: ARM | Gate Smashers', url: 'https://www.youtube.com/watch?v=GMa69BgMWC4', duration: '25:00' },
      { id: 'ap-i3', level: 'Intermediate', title: 'Lec-18: Apriori in Data Mining', url: 'https://www.youtube.com/watch?v=o_hnNBM0jtk', duration: '12:58' },
      { id: 'ap-i4', level: 'Intermediate', title: 'ARM | Edureka Rewind', url: 'https://www.youtube.com/watch?v=4RYmoBQK-HQ', duration: '20:00' },
      { id: 'ap-i5', level: 'Intermediate', title: 'Tutorial For Beginners | DS Rewind - 2', url: 'https://www.youtube.com/watch?v=4Za_38fqmXo', duration: '20:00' },
      { id: 'ap-e1', level: 'Expert', title: 'The Apriori Algorithm (Imperial College)', url: 'https://www.youtube.com/watch?v=Hk1zFOMLTrw', duration: '15:00' },
      { id: 'ap-e2', level: 'Expert', title: 'Suggestion of Products Via Apriori', url: 'https://www.youtube.com/watch?v=_lvaSO_BrDA', duration: '20:00' },
      { id: 'ap-e3', level: 'Expert', title: 'Apriori Algorithm Advanced Playlist', url: 'https://www.youtube.com/playlist?list=PLwygfZkjOfgntuQpbvauPGKfigZCzCBTN', duration: 'Varies' }
    ],
    quiz: [
      {
        id: 'ap_quiz_1',
        question: 'What is the primary purpose of the Apriori algorithm?',
        options: ['Classification', 'Association rule mining', 'Regression analysis', 'Clustering'],
        correctAnswer: 1,
        solution: 'Apriori is used to discover frequent itemsets and association rules from transactional data.'
      },
      {
        id: 'ap_quiz_2',
        question: 'Support in Apriori measures:',
        options: ['Rule accuracy', 'Frequency of the itemset', 'Strength of association', 'Confidence of the rule'],
        correctAnswer: 1,
        solution: 'Support measures how often an itemset appears in the dataset.'
      },
      {
        id: 'ap_quiz_3',
        question: 'The Apriori principle states that if an itemset is infrequent, then:',
        options: ['All supersets are frequent', 'All subsets are infrequent', 'All supersets are infrequent', 'Its support increases'],
        correctAnswer: 2,
        solution: 'If an itemset is infrequent, its supersets cannot be frequent either.'
      },
      {
        id: 'ap_quiz_4',
        question: 'What does confidence measure?',
        options: ['How often X and Y appear together', 'How likely Y appears given X', 'The lift of the rule', 'The total support of X'],
        correctAnswer: 1,
        solution: 'Confidence measures the probability of Y appearing when X is present.'
      },
      {
        id: 'ap_quiz_5',
        question: 'If Support(A,B)=0.20 and Support(A)=0.40, what is Confidence(A->B)?',
        options: ['0.20', '0.40', '0.50', '0.80'],
        correctAnswer: 2,
        solution: 'Confidence = Support(A,B) / Support(A) = 0.20 / 0.40 = 0.50.'
      }
    ],
    questionBank: {
      mcqs: [
        { 
          id: 'ap_mcq_1', 
          question: 'What is the primary use of the Apriori algorithm?', 
          options: ['Classification', 'Association Rule Mining and Frequent Itemset Discovery', 'Regression', 'Clustering'], 
          correctAnswer: 1, 
          solution: 'Apriori finds relationships (associations) between items in transaction data and discovers frequent itemsets.' 
        },
        { 
          id: 'ap_mcq_2', 
          question: 'What does "Support" measure in Apriori?', 
          options: ['Rule accuracy', 'Frequency of itemset occurrence', 'Conditional probability', 'Interestingness'], 
          correctAnswer: 1, 
          solution: 'Support = Number of transactions containing itemset / Total transactions. Higher support = itemset appears more frequently.' 
        },
        { 
          id: 'ap_mcq_3', 
          question: 'What does "Confidence" measure?', 
          options: ['Accuracy of prediction', 'Probability of consequent given antecedent', 'Item frequency', 'Number of rules'], 
          correctAnswer: 1, 
          solution: 'Confidence(A→B) = Support(A∪B) / Support(A). Measures how often B appears when A appears.' 
        },
        { 
          id: 'ap_mcq_4', 
          question: 'What is "Lift" in association rules?', 
          options: ['Height of rule strength', 'Ratio of observed to expected frequency', 'Support value', 'Confidence percentage'], 
          correctAnswer: 1, 
          solution: 'Lift(A→B) = Support(A∪B) / (Support(A) × Support(B)). Lift>1 indicates positive association.' 
        },
        { 
          id: 'ap_mcq_5', 
          question: 'Which principle reduces search space in Apriori?', 
          options: ['Downward Closure (Apriori Principle)', 'Greedy Algorithm', 'Divide and Conquer', 'Dynamic Programming'], 
          correctAnswer: 0, 
          solution: 'The Apriori Principle: If itemset is infrequent, all supersets are infrequent. Prunes candidates early.' 
        },
        { 
          id: 'ap_mcq_6', 
          question: 'If itemset {A,B} has support 2%, what is true for {A,B,C}?', 
          options: ['Support must be > 2%', 'Support must be exactly 2%', 'Support must be ≤ 2%', 'Support must be < 0.5%'], 
          correctAnswer: 2, 
          solution: 'Apriori Principle: Supersets cannot have higher support than subsets. Support({A,B,C}) ≤ Support({A,B}).' 
        },
        { 
          id: 'ap_mcq_7', 
          question: 'What is "minimum support threshold"?', 
          options: ['Minimum rule confidence', 'Minimum transaction count required for itemset', 'Maximum itemset size', 'Total number of rules'], 
          correctAnswer: 1, 
          solution: 'Min support: Itemsets must appear in at least this fraction of transactions. Typical values: 1-5%. Prevents considering rare items.' 
        },
        { 
          id: 'ap_mcq_8', 
          question: 'What does the "Join step" in Apriori do?', 
          options: ['Calculate confidence', 'Prune itemsets', 'Combine (k-1)-itemsets to generate k-itemsets', 'Remove duplicates'], 
          correctAnswer: 2, 
          solution: 'Join merges frequent (k-1)-itemsets to create candidate k-itemsets for the next iteration.' 
        },
        { 
          id: 'ap_mcq_9', 
          question: 'What does the "Prune step" in Apriori do?', 
          options: ['Remove duplicates', 'Remove candidates with infrequent subsets', 'Calculate support', 'Generate rules'], 
          correctAnswer: 1, 
          solution: 'Prune eliminates candidates whose (k-1)-subsets are not frequent, based on Apriori Principle.' 
        },
        { 
          id: 'ap_mcq_10', 
          question: 'How many database scans does Apriori require for finding k-itemsets?', 
          options: ['1 scan', 'k scans', 'k-1 scans', 'log(k) scans'], 
          correctAnswer: 1, 
          solution: 'Apriori requires k database scans to find all k-itemsets; one scan per itemset size.' 
        }
      ],
      fillBlanks: [
        { 
          id: 'ap_fb_1', 
          question: 'The Apriori algorithm was proposed by _____ and Srikant in 1994.', 
          answer: 'Agrawal' 
        },
        { 
          id: 'ap_fb_2', 
          question: 'Confidence(X→Y) = Support(X ∪ Y) / Support(____).', 
          answer: 'X' 
        },
        { 
          id: 'ap_fb_3', 
          question: 'The _____ property states: if itemset is infrequent, all supersets are infrequent.', 
          answer: 'Apriori' 
        },
        { 
          id: 'ap_fb_4', 
          question: '_____ is a popular technique for finding frequent itemsets from transactional data.', 
          answer: 'Market Basket Analysis' 
        },
        { 
          id: 'ap_fb_5', 
          question: 'Lift(A→B) = Support(A ∪ B) / (Support(A) × Support(____)).', 
          answer: 'B' 
        },
        { 
          id: 'ap_fb_6', 
          question: 'The two main steps of Apriori are _____ and _____.', 
          answer: 'Join|Prune' 
        },
        { 
          id: 'ap_fb_7', 
          question: '_____ itemsets are those that appear less frequently than the minimum support threshold.', 
          answer: 'Infrequent' 
        },
        { 
          id: 'ap_fb_8', 
          question: 'An association rule X→Y is typically represented as having three measures: support, confidence, and _____.', 
          answer: 'lift' 
        }
      ],
      matchFollowing: [
        { 
          id: 'ap_mf_1', 
          term: 'Support', 
          definition: 'Fraction of transactions containing itemset',
          answer: 'Support'
        },
        { 
          id: 'ap_mf_2', 
          term: 'Confidence', 
          definition: 'Probability of Y given X in rule X→Y',
          answer: 'Confidence'
        },
        { 
          id: 'ap_mf_3', 
          term: 'Lift', 
          definition: 'Ratio of observed to expected frequency; >1 = positive association',
          answer: 'Lift'
        },
        { 
          id: 'ap_mf_4', 
          term: 'Itemset', 
          definition: 'Collection of one or more items',
          answer: 'Itemset'
        },
        { 
          id: 'ap_mf_5', 
          term: 'Transaction', 
          definition: 'Set of items purchased together',
          answer: 'Transaction'
        },
        { 
          id: 'ap_mf_6', 
          term: 'Association Rule', 
          definition: 'Implication of form X→Y between itemsets',
          answer: 'Association Rule'
        },
        { 
          id: 'ap_mf_7', 
          term: 'Database Scan', 
          definition: 'Reading entire transaction database once',
          answer: 'Database Scan'
        },
        { 
          id: 'ap_mf_8', 
          term: 'FP-Growth', 
          definition: 'Alternative algorithm avoiding candidate generation',
          answer: 'FP-Growth'
        }
      ],
      trueFalse: [
        { 
          id: 'ap_tf_1', 
          question: 'Apriori requires only one database scan.', 
          answer: false, 
          explanation: 'Apriori requires multiple scans—one scan per itemset size k to find k-itemsets.' 
        },
        { 
          id: 'ap_tf_2', 
          question: 'If an itemset is infrequent, all its supersets are also infrequent.', 
          answer: true, 
          explanation: 'This is the core Apriori Principle used for pruning; infrequent subsets cannot form frequent supersets.' 
        },
        { 
          id: 'ap_tf_3', 
          question: 'Lift > 1 indicates a positive association between items.', 
          answer: true, 
          explanation: 'Lift > 1 means items appear together more often than random chance; negative association when Lift < 1.' 
        },
        { 
          id: 'ap_tf_4', 
          question: 'Confidence can exceed 100%.', 
          answer: false, 
          explanation: 'Confidence is a probability; it ranges from 0% to 100%.' 
        },
        { 
          id: 'ap_tf_5', 
          question: 'High support and confidence always indicate interesting rules.', 
          answer: false, 
          explanation: 'High metrics can indicate obvious rules; lift and domain knowledge help identify truly interesting patterns.' 
        },
        { 
          id: 'ap_tf_6', 
          question: 'FP-Growth is more efficient than Apriori for dense databases.', 
          answer: true, 
          explanation: 'FP-Growth avoids candidate generation by using a tree structure; more efficient than Apriori.' 
        },
        { 
          id: 'ap_tf_7', 
          question: 'Association rule X→Y implies Y→X has the same confidence.', 
          answer: false, 
          explanation: 'Confidence(X→Y) ≠ Confidence(Y→X) in general; rules are directional.' 
        }
      ],
      shortAnswers: [
        { 
          id: 'ap_sa_1', 
          question: 'Define Market Basket Analysis.', 
          answer: 'A mining technique analyzing customer purchase patterns to find relationships between items, optimizing product placement and cross-selling strategies.' 
        },
        { 
          id: 'ap_sa_2', 
          question: 'What is the "rare item problem" in Apriori?', 
          answer: 'Important rules involving rare items being missed when using uniform high support thresholds; rare but valuable patterns are pruned.' 
        },
        { 
          id: 'ap_sa_3', 
          question: 'Explain the difference between Support and Confidence.', 
          answer: 'Support: How often itemset appears in dataset. Confidence: How often B appears when A appears, i.e., conditional probability.' 
        },
        { 
          id: 'ap_sa_4', 
          question: 'What advantage does FP-Growth have over Apriori?', 
          answer: 'FP-Growth avoids generating candidate itemsets by using a compressed tree structure, requiring only 2 database scans instead of multiple.' 
        },
        { 
          id: 'ap_sa_5', 
          question: 'What does an association rule A→B with Lift=2.5 indicate?', 
          answer: 'A and B appear together 2.5 times more often than would be expected by chance; a strong positive association.' 
        }
      ],
      longAnswers: [
        { 
          id: 'ap_la_1', 
          question: 'Describe the Apriori algorithm with Join and Prune steps in detail.', 
          answer: '1) Set min_support threshold. 2) Find all 1-itemsets with support ≥ threshold. 3) Join: Merge frequent (k-1)-itemsets to create k-itemset candidates. 4) Prune: Remove candidates containing infrequent (k-1)-subsets (Apriori Principle). 5) Count support for remaining candidates via database scan. 6) Keep k-itemsets meeting min_support. 7) Repeat steps 3-6 until no new candidates. 8) Generate association rules from frequent itemsets using min_confidence.' 
        },
        { 
          id: 'ap_la_2', 
          question: 'Compare Apriori and FP-Growth algorithms.', 
          answer: 'Apriori: Uses candidate generation; requires k database scans for k-itemsets; suitable for small to medium datasets. FP-Growth: Builds FP-tree; requires 2 passes only; more memory-intensive; better for dense databases. Apriori: Generates candidates then tests; simple, interpretable. FP-Growth: Directly mines patterns; faster but more complex implementation.' 
        },
        { 
          id: 'ap_la_3', 
          question: 'How do you generate association rules from frequent itemsets and evaluate them?', 
          answer: 'For each frequent itemset X with |X|≥2: Generate all non-empty subsets A of X. For each subset A: Create rule A→(X-A). Calculate confidence = Support(X)/Support(A). If confidence ≥ min_confidence, keep rule. Filter by lift, leverage, or conviction for final rules. Example: {Milk,Bread} generates Milk→Bread and Bread→Milk.' 
        },
        { 
          id: 'ap_la_4', 
          question: 'Discuss practical applications and limitations of Apriori.', 
          answer: 'Applications: Retail (cross-selling), web usage mining, social networks, recommendation systems. Limitations: Generates huge candidate sets; multiple scans expensive; scalability issues with large datasets; cold-start problem for new items; difficult to handle rare but valuable patterns; real-time processing challenging. Solutions: FP-Growth, sampling, parallel processing.' 
        },
        { 
          id: 'ap_la_5', 
          question: 'How do support, confidence, and lift relate to finding useful rules?', 
          answer: 'Support: Itemset frequency; filters out rare items. Confidence: Rule strength; confidence(A→B)=P(B|A). Lift: Correlation indicator; Lift>1 means positive association, <1 means negative. To find useful rules: min_support eliminates infrequent itemsets; min_confidence filters weak rules; lift identifies truly associated items vs. coincidences. Example: High confidence + High lift = strong, actionable rule.' 
        }
      ],
      numerical: [
        { 
          id: 'ap_num_1', 
          question: 'In 1000 transactions: Support(Milk,Diaper)=150, Support(Milk)=300. Calculate Confidence(Milk→Diaper).', 
          solution: 'Confidence = 150 / 300 = 0.50 or 50%' 
        },
        { 
          id: 'ap_num_2', 
          question: 'Support(B,M)=0.25, Support(B)=0.4, Support(M)=0.5. Calculate Lift(B→M).', 
          solution: 'Lift = 0.25 / (0.4 × 0.5) = 0.25 / 0.20 = 1.25' 
        },
        { 
          id: 'ap_num_3', 
          question: 'If rule A→B has Confidence=80%, Support(A)=20%, calculate Support(A∪B).', 
          solution: 'Confidence = Support(A∪B) / Support(A). 0.80 = Support(A∪B) / 0.20. Support(A∪B) = 0.16 or 16%' 
        },
        { 
          id: 'ap_num_4', 
          question: 'Database has 5000 transactions. Support(X)=100, Support(Y)=150, Support(X,Y)=50. Calculate Lift(X→Y).', 
          solution: 'Sup(X)=100/5000=0.02, Sup(Y)=150/5000=0.03, Sup(X,Y)=50/5000=0.01. Lift=0.01/(0.02×0.03)=0.01/0.0006=16.67' 
        }
      ],
      scenarios: [
        { 
          id: 'ap_sc_1', 
          title: 'Retail Store Product Placement Strategy', 
          context: 'Supermarket has transaction data showing 500,000 customer purchases. Manager wants to improve cross-selling.', 
          tasks: ['Apply Apriori with min_support=2%', 'Find rules with min_confidence=50%', 'Use Lift to identify strongest associations'], 
          solution: 'Run Apriori: finds {Milk,Bread} (sup=4%, conf=70%, lift=2.0). Place milk near bread. {Chips,Beer} (sup=3%, conf=80%, lift=3.5) - strong association. Bundle offers on these items. {Batteries,Remote} (sup=1.5%, conf=60%, lift=1.2) - below min_support but interesting; consider strategic placement.' 
        },
        { 
          id: 'ap_sc_2', 
          title: 'Website User Behavior Analysis', 
          context: 'E-commerce site tracks user browsing sessions. Goal: Improve product recommendations and website layout.', 
          tasks: ['Analyze frequent co-browsing patterns', 'Identify navigation improvements', 'Recommend products accurately'], 
          solution: 'Transactions = browsing sessions. Items = product categories. Apriori finds {Shoes,Socks} frequently together. Place Socks near Shoes online. {Electronics,Protective Cases} (high lift). Recommend cases when user views electronics. Rules with low support but high lift indicate niche opportunities (specialty products).' 
        }
      ]
    }
  }
];

// Points System Constants
export const POINTS_VALUES = {
  coding_learn: 3,           // +3 XP per learn step
  coding_practice_base: 12,  // +12 XP for dependent practice (full)
  coding_practice_independent: 25,  // +25 XP for independent practice (full)
  coding_practice_hint_penalty: 2,  // -2 per hint (dependent)
  coding_test: 50,           // +50 XP for full test completion
  quiz_correct: 5,           // +5 points per correct quiz answer
  topic_mastery_mult: 20,    // quiz score × 20 for topic mastery
  material_download: 2,      // +2 points per material download
  sandbox_execution: 1,      // +1 point per algorithm run
};

export const PRIZE_TIERS = [
  {
    tier: 'None',
    minPoints: 0,
    maxPoints: 99,
    badge: '🌱',
    title: 'Seedling',
    description: 'Just starting your learning journey',
    rewards: ['Access to learning materials']
  },
  {
    tier: 'Bronze',
    minPoints: 100,
    maxPoints: 499,
    badge: '🥉',
    title: 'Bronze Scholar',
    description: 'You\'re building momentum!',
    rewards: ['Certificate of Participation', 'Topic Completion Badge', 'Discussion Forum Access']
  },
  {
    tier: 'Silver',
    minPoints: 500,
    maxPoints: 999,
    badge: '🥈',
    title: 'Silver Scholar',
    description: 'Excellent progress! You\'re becoming an expert.',
    rewards: ['Advanced Tutorials', 'Expert Q&A Access', 'Certificate of Excellence']
  },
  {
    tier: 'Gold',
    minPoints: 1000,
    maxPoints: 1999,
    badge: '🥇',
    title: 'Gold Scholar',
    description: 'Outstanding! You\'re mastering these topics.',
    rewards: ['Personalized Mentoring', 'Master Class Access', 'Gold Certificate', 'GitHub Badge']
  },
  {
    tier: 'Platinum',
    minPoints: 2000,
    maxPoints: 4999,
    badge: '💎',
    title: 'Platinum Expert',
    description: 'You\'ve achieved mastery! Incredible dedication.',
    rewards: ['1-on-1 Consultation', 'Research Paper Access', 'Speaking Opportunity', 'Platinum Certificate']
  },
  {
    tier: 'Diamond',
    minPoints: 5000,
    maxPoints: Infinity,
    badge: '👑',
    title: 'Diamond Master',
    description: 'Supreme expert status! You\'re a legend in your field.',
    rewards: ['Exclusive Workshop Invites', 'Legacy Member Status', 'Custom Course Creation', 'Hall of Fame']
  }
];
