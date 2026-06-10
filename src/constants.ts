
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
    modules: [
      { id: 'cn-m1', name: 'Module 1: Introduction to Computer Networks', order: 1 },
      { id: 'cn-m2', name: 'Module 2: Data Link Layer & MAC Protocols', order: 2 },
      { id: 'cn-m3', name: 'Module 3: Network Layer & Routing', order: 3 },
      { id: 'cn-m4', name: 'Module 4: Transport Layer Protocols', order: 4 },
      { id: 'cn-m5', name: 'Module 5: Application Layer & Security', order: 5 },
    ]
  },
  {
    id: 'iot',
    name: 'Internet of Things',
    credits: 3,
    icon: 'Radio',
    modules: [
      { id: 'iot-m1', name: 'Module 1: Introduction to IoT Architecture', order: 1 },
      { id: 'iot-m2', name: 'Module 2: Sensors, Actuators & Hardware Platforms', order: 2 },
      { id: 'iot-m3', name: 'Module 3: IoT Connectivity & Protocols', order: 3 },
      { id: 'iot-m4', name: 'Module 4: IoT Data Cloud Integration', order: 4 },
      { id: 'iot-m5', name: 'Module 5: IoT Security & Smart Applications', order: 5 },
    ]
  },
  {
    id: 'calc',
    name: 'Calculus',
    credits: 2,
    icon: 'Calculator',
    modules: [
      { id: 'calc-m1', name: 'Module 1: Limits, Continuity & Single-Variable Calculus', order: 1 },
      { id: 'calc-m2', name: 'Module 2: Infinite Sequences & Series', order: 2 },
      { id: 'calc-m3', name: 'Module 3: Multivariable Calculus & Partial Derivatives', order: 3 },
      { id: 'calc-m4', name: 'Module 4: Multiple Integrals & Coordinate Systems', order: 4 },
      { id: 'calc-m5', name: 'Module 5: Vector Calculus & Field Theorems', order: 5 },
    ]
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
    quiz: [],
    questionBank: {
    "mcqs": [
        {
            "id": "km_mcq_1",
            "question": "What is the primary objective of K-Means clustering?",
            "options": [
                "Minimize variance between clusters",
                "Minimize within-cluster sum of squares (inertia)",
                "Maximize distance between data points",
                "Reduce dimensionality"
            ],
            "correctAnswer": 1,
            "solution": "K-Means aims to minimize within-cluster sum of squares (WCSS).",
            "difficulty": "Easy"
        },
        {
            "id": "km_mcq_2",
            "question": "What does the 'K' in K-Means represent?",
            "options": [
                "The number of features",
                "The number of iterations",
                "The number of clusters",
                "The learning rate"
            ],
            "correctAnswer": 2,
            "solution": "The parameter K defines the number of clusters to partition the data into.",
            "difficulty": "Easy"
        },
        {
            "id": "km_mcq_3",
            "question": "Which distance metric is most commonly used in standard K-Means?",
            "options": [
                "Manhattan distance",
                "Euclidean distance",
                "Cosine similarity",
                "Chebyshev distance"
            ],
            "correctAnswer": 1,
            "solution": "Standard K-Means utilizes Euclidean distance to measure similarity.",
            "difficulty": "Easy"
        },
        {
            "id": "km_mcq_4",
            "question": "True or False: K-Means is a supervised learning algorithm.",
            "options": [
                "True",
                "False"
            ],
            "correctAnswer": 1,
            "solution": "K-Means is unsupervised because it clusters unlabeled datasets.",
            "difficulty": "Easy"
        },
        {
            "id": "km_mcq_5",
            "question": "How does the 'Elbow Method' signify an optimal K?",
            "options": [
                "When inertia increases sharply",
                "When the curve bend indicates WCSS rate of decrease slows down",
                "When the number of clusters equals the sample size",
                "When all points belong to one cluster"
            ],
            "correctAnswer": 1,
            "solution": "The elbow represents the point where adding more clusters yields diminishing returns in WCSS reduction.",
            "difficulty": "Medium"
        },
        {
            "id": "km_mcq_6",
            "question": "What is the time complexity of a single iteration of K-Means?",
            "options": [
                "O(N log N)",
                "O(N * K * D)",
                "O(N^2)",
                "O(K^2)"
            ],
            "correctAnswer": 1,
            "solution": "Each iteration computes distances for N samples against K centroids in D dimensions, giving O(N*K*D).",
            "difficulty": "Medium"
        },
        {
            "id": "km_mcq_7",
            "question": "How does K-Means++ improve standard K-Means?",
            "options": [
                "By automatically choosing K",
                "By selecting initial centroids that are distant from each other",
                "By finding arbitrary cluster shapes",
                "By running iterations in parallel"
            ],
            "correctAnswer": 1,
            "solution": "K-Means++ uses a probability distribution to spread out initial centroids, avoiding poor local minima.",
            "difficulty": "Medium"
        },
        {
            "id": "km_mcq_8",
            "question": "Why is standardizing features before running K-Means important?",
            "options": [
                "To make the data values positive",
                "To prevent features with larger scales from dominating the distance metric",
                "To speed up file download times",
                "To convert categorical labels"
            ],
            "correctAnswer": 1,
            "solution": "Euclidean distance is sensitive to scale; standardization ensures features contribute equally.",
            "difficulty": "Medium"
        },
        {
            "id": "km_mcq_9",
            "question": "Why is WCSS guaranteed to decrease or remain constant after each update step?",
            "options": [
                "The centroid is the coordinate-wise mean, which mathematically minimizes WCSS for that cluster partition",
                "Because Euclidean distance is always non-negative",
                "It uses gradient descent with a decaying learning rate",
                "It is guaranteed by the central limit theorem"
            ],
            "correctAnswer": 0,
            "solution": "Updating a centroid to the mean of its cluster strictly minimizes WCSS for those assigned points.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_mcq_10",
            "question": "K-Means is a limiting case of which probabilistic model?",
            "options": [
                "Gaussian Mixture Models (EM) as covariance variances approach zero",
                "Naive Bayes Classifier",
                "Logistic Regression",
                "Principal Component Analysis"
            ],
            "correctAnswer": 0,
            "solution": "As the covariance variance in EM for GMM approaches zero, soft assignments collapse to hard assignments, matching K-Means.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_mcq_11",
            "question": "If a data point has a Silhouette coefficient of -0.8, what does this suggest?",
            "options": [
                "The point is perfectly placed",
                "The point is likely assigned to the wrong cluster",
                "The point is a cluster centroid",
                "The clustering has converged"
            ],
            "correctAnswer": 1,
            "solution": "A negative score means the point is closer to a neighboring cluster than its own.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_mcq_12",
            "question": "What is a major limitation of K-Means on complex geometric datasets like concentric rings?",
            "options": [
                "It is computationally too slow",
                "It assumes convex, spherical cluster boundaries due to Euclidean distance",
                "It cannot handle multi-dimensional arrays",
                "It requires pre-labeled categories to run"
            ],
            "correctAnswer": 1,
            "solution": "Standard Euclidean distance biases K-Means toward circular/spherical cluster shapes.",
            "difficulty": "Difficult"
        }
    ],
    "fillBlanks": [
        {
            "id": "km_fb_1",
            "question": "The _____ is the mean position of all data points assigned to a cluster.",
            "answer": "centroid",
            "difficulty": "Easy"
        },
        {
            "id": "km_fb_2",
            "question": "The _____ method helps in finding the optimal value of K.",
            "answer": "Elbow",
            "difficulty": "Easy"
        },
        {
            "id": "km_fb_3",
            "question": "K-Means clustering is a type of _____ learning.",
            "answer": "unsupervised",
            "difficulty": "Easy"
        },
        {
            "id": "km_fb_4",
            "question": "The standard distance metric used in K-Means is _____ distance.",
            "answer": "Euclidean",
            "difficulty": "Easy"
        },
        {
            "id": "km_fb_5",
            "question": "K-Means is highly sensitive to _____ which can distort cluster centroids.",
            "answer": "outliers",
            "difficulty": "Medium"
        },
        {
            "id": "km_fb_6",
            "question": "The _____ coefficient is computed to evaluate clustering quality when ground truth is unknown.",
            "answer": "silhouette",
            "difficulty": "Medium"
        },
        {
            "id": "km_fb_7",
            "question": "WCSS stands for Within-Cluster Sum of _____.",
            "answer": "Squares",
            "difficulty": "Medium"
        },
        {
            "id": "km_fb_8",
            "question": "The _____ initialization method spreads out centroids to avoid local minima.",
            "answer": "K-Means++",
            "difficulty": "Medium"
        },
        {
            "id": "km_fb_9",
            "question": "The WCSS value calculated at convergence is also known as cluster _____.",
            "answer": "inertia",
            "difficulty": "Difficult"
        },
        {
            "id": "km_fb_10",
            "question": "In contrast to K-Means, DBSCAN is a _____ clustering algorithm.",
            "answer": "density-based",
            "difficulty": "Difficult"
        },
        {
            "id": "km_fb_11",
            "question": "Standardizing features is crucial because Euclidean distance is sensitive to feature _____.",
            "answer": "scales/variance",
            "difficulty": "Difficult"
        },
        {
            "id": "km_fb_12",
            "question": "K-Means is guaranteed to reach convergence because there are a _____ number of ways to partition N points.",
            "answer": "finite",
            "difficulty": "Difficult"
        }
    ],
    "matchFollowing": [
        {
            "id": "km_mf_1",
            "term": "K",
            "definition": "Number of clusters to partition the dataset into",
            "answer": "K",
            "difficulty": "Easy"
        },
        {
            "id": "km_mf_2",
            "term": "Euclidean",
            "definition": "Straight-line distance metric",
            "answer": "Euclidean",
            "difficulty": "Easy"
        },
        {
            "id": "km_mf_3",
            "term": "Centroid",
            "definition": "Mean position of all points in a cluster",
            "answer": "Centroid",
            "difficulty": "Easy"
        },
        {
            "id": "km_mf_4",
            "term": "Unsupervised",
            "definition": "Learning style using unlabeled data",
            "answer": "Unsupervised",
            "difficulty": "Easy"
        },
        {
            "id": "km_mf_5",
            "term": "Elbow Method",
            "definition": "Technique to choose the optimal value of K",
            "answer": "Elbow Method",
            "difficulty": "Medium"
        },
        {
            "id": "km_mf_6",
            "term": "Outliers",
            "definition": "Values that distort centroid coordinate calculation",
            "answer": "Outliers",
            "difficulty": "Medium"
        },
        {
            "id": "km_mf_7",
            "term": "WCSS",
            "definition": "Inertia or tightness measurement of clusters",
            "answer": "WCSS",
            "difficulty": "Medium"
        },
        {
            "id": "km_mf_8",
            "term": "Silhouette",
            "definition": "Compares cluster cohesion to separation",
            "answer": "Silhouette",
            "difficulty": "Medium"
        },
        {
            "id": "km_mf_9",
            "term": "K-Means++",
            "definition": "Smart centroid initialization heuristic",
            "answer": "K-Means++",
            "difficulty": "Difficult"
        },
        {
            "id": "km_mf_10",
            "term": "Soft Clustering",
            "definition": "Assigns probability of belonging to each cluster",
            "answer": "Soft Clustering",
            "difficulty": "Difficult"
        },
        {
            "id": "km_mf_11",
            "term": "Inertia",
            "definition": "Monotonically decreasing target metric",
            "answer": "Inertia",
            "difficulty": "Difficult"
        },
        {
            "id": "km_mf_12",
            "term": "DBSCAN",
            "definition": "Identifies clusters of arbitrary shapes",
            "answer": "DBSCAN",
            "difficulty": "Difficult"
        }
    ],
    "trueFalse": [
        {
            "id": "km_tf_1",
            "question": "K-Means requires labeled target classes to perform clustering.",
            "answer": false,
            "explanation": "It is an unsupervised learning algorithm working entirely on unlabeled input features.",
            "difficulty": "Easy"
        },
        {
            "id": "km_tf_2",
            "question": "The user must specify the value of K before running standard K-Means.",
            "answer": true,
            "explanation": "K is a pre-defined hyperparameter that indicates the number of clusters.",
            "difficulty": "Easy"
        },
        {
            "id": "km_tf_3",
            "question": "Standard K-Means works with Euclidean distance calculations.",
            "answer": true,
            "explanation": "Euclidean distance is the default metric used to assign points to their nearest centroid.",
            "difficulty": "Easy"
        },
        {
            "id": "km_tf_4",
            "question": "K-Means is a supervised classification algorithm.",
            "answer": false,
            "explanation": "K-Means is unsupervised clustering, not supervised classification.",
            "difficulty": "Easy"
        },
        {
            "id": "km_tf_5",
            "question": "Outliers in the dataset have no effect on the final centroid coordinates.",
            "answer": false,
            "explanation": "Since centroids are coordinate-wise averages, outliers pull them significantly away from dense areas.",
            "difficulty": "Medium"
        },
        {
            "id": "km_tf_6",
            "question": "The WCSS value can sometimes increase after updating the centroids.",
            "answer": false,
            "explanation": "The update step updates centroids to the mean, which mathematically guarantees WCSS decreases or stays the same.",
            "difficulty": "Medium"
        },
        {
            "id": "km_tf_7",
            "question": "K-Means is guaranteed to find the global minimum for WCSS.",
            "answer": false,
            "explanation": "It often converges to local minima; centroid initialization heavily affects the final outcome.",
            "difficulty": "Medium"
        },
        {
            "id": "km_tf_8",
            "question": "Feature scaling has no impact on Euclidean distance metrics in K-Means.",
            "answer": false,
            "explanation": "Scaling is critical because features with larger numerical ranges will dominate the distance calculation.",
            "difficulty": "Medium"
        },
        {
            "id": "km_tf_9",
            "question": "K-Means is equivalent to EM for GMM where all cluster covariance matrices are spherical and approach zero variance.",
            "answer": true,
            "explanation": "In this limit, GMM soft probabilities collapse to hard assignments, matching K-Means exactly.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_tf_10",
            "question": "Standard K-Means is mathematically guaranteed to converge in a finite number of iterations.",
            "answer": true,
            "explanation": "There is a finite number of partitions of N points into K clusters. WCSS decreases monotonically, preventing cycles.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_tf_11",
            "question": "The silhouette score of a cluster can be higher than 1.0.",
            "answer": false,
            "explanation": "Silhouette score ranges from -1.0 (misclustered) to +1.0 (highly separated).",
            "difficulty": "Difficult"
        },
        {
            "id": "km_tf_12",
            "question": "K-Means++ initialization guarantees that standard iterations will run in half the time.",
            "answer": false,
            "explanation": "K-Means++ improves accuracy and convergence quality, but does not guarantee faster individual iterations.",
            "difficulty": "Difficult"
        }
    ],
    "shortAnswers": [
        {
            "id": "km_sa_1",
            "question": "Define cluster centroid in K-Means.",
            "answer": "The geometric center of all data points assigned to a specific cluster, calculated as the coordinate-wise mean.",
            "difficulty": "Easy"
        },
        {
            "id": "km_sa_2",
            "question": "What is the role of K in K-Means?",
            "answer": "K is the predefined number of clusters to partition the dataset into.",
            "difficulty": "Easy"
        },
        {
            "id": "km_sa_3",
            "question": "Why is K-Means classified as unsupervised?",
            "answer": "It groups data points based on feature similarity without using labels or target outputs.",
            "difficulty": "Easy"
        },
        {
            "id": "km_sa_4",
            "question": "Which distance metric is default in standard K-Means?",
            "answer": "Euclidean distance.",
            "difficulty": "Easy"
        },
        {
            "id": "km_sa_5",
            "question": "What is Inertia in K-Means?",
            "answer": "The sum of squared distances of samples to their closest cluster center (WCSS), measuring cluster compactness.",
            "difficulty": "Medium"
        },
        {
            "id": "km_sa_6",
            "question": "Explain the Elbow Method.",
            "answer": "Plotting WCSS vs. K and selecting the K where WCSS rate of decrease slows down, resembling an elbow.",
            "difficulty": "Medium"
        },
        {
            "id": "km_sa_7",
            "question": "What is K-Means++?",
            "answer": "A smart centroid initialization algorithm that spreads out initial centroids probabilistically to prevent local minima.",
            "difficulty": "Medium"
        },
        {
            "id": "km_sa_8",
            "question": "Why is feature standardization important?",
            "answer": "It ensures features with larger scales do not dominate the distance calculations and clustering output.",
            "difficulty": "Medium"
        },
        {
            "id": "km_sa_9",
            "question": "Explain the Silhouette Coefficient.",
            "answer": "Measures cluster quality: s = (b - a) / max(a, b), comparing point-to-cluster distance (a) to nearest-cluster distance (b).",
            "difficulty": "Difficult"
        },
        {
            "id": "km_sa_10",
            "question": "Why does K-Means fail on non-convex datasets?",
            "answer": "Euclidean distance-based clustering assumes spherical shapes, creating linear decision boundaries that split complex geometries.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_sa_11",
            "question": "Provide the mathematical basis for K-Means finite convergence.",
            "answer": "There are K^N partitions. WCSS decreases monotonically at each step; since configurations cannot repeat, convergence must occur in finite steps.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_sa_12",
            "question": "Contrast hard vs soft clustering.",
            "answer": "Hard assigns points to one cluster exclusively (e.g. K-Means); soft assigns membership probabilities (e.g. GMM).",
            "difficulty": "Difficult"
        }
    ],
    "longAnswers": [
        {
            "id": "km_la_1",
            "question": "Explain the basic steps of the standard K-Means algorithm.",
            "answer": "Define the number of clusters K.\nInitialize K centroids at random coordinates.\nAssign each data point to its nearest centroid using Euclidean distance.\nRecompute each centroid position as the arithmetic mean of all its assigned points.\nRepeat assignment and update iterations until cluster assignments stabilize.",
            "difficulty": "Easy"
        },
        {
            "id": "km_la_2",
            "question": "Describe the function of K and how choosing a bad K affects results.",
            "answer": "K is the primary hyperparameter determining partitioning resolution.\nAn overly small K blends multiple distinct classes together, obscuring patterns.\nAn excessively large K oversegments clusters, resulting in artificial subgroups.\nIn the extreme case of K=N, every point is its own centroid, rendering clustering trivial.",
            "difficulty": "Easy"
        },
        {
            "id": "km_la_3",
            "question": "Detail how centroids are updated in the iteration loop.",
            "answer": "Identify all data points assigned to a specific cluster ID.\nSum the coordinate values for each feature dimension separately.\nDivide each coordinate sum by the total number of points in that cluster.\nUpdate the cluster's centroid vector to this new mean coordinate.",
            "difficulty": "Easy"
        },
        {
            "id": "km_la_4",
            "question": "What type of data is appropriate for standard K-Means?",
            "answer": "Continuous numerical data is required for calculating geometric means.\nEuclidean distance requires continuous scale variables to measure straight-line proximity.\nCategorical data has no defined mean, making centroid updating impossible.\nBinary or ordinal features distort clusters unless specifically scaled or converted.",
            "difficulty": "Easy"
        },
        {
            "id": "km_la_5",
            "question": "Explain the impact of outliers and how to mitigate them.",
            "answer": "Outliers pull centroids towards themselves, skewing cluster boundaries.\nThey distort coordinate means, shifting centroids away from actual dense regions.\nMitigate by identifying and removing outliers during preprocessing.\nAlternative: Use K-Medoids (uses actual medoid points) or density-based clustering like DBSCAN.",
            "difficulty": "Medium"
        },
        {
            "id": "km_la_6",
            "question": "Detail the Elbow Method, how it works, and its limitations.",
            "answer": "Compute WCSS (Inertia) across a sequential range of K values.\nPlot K on the x-axis and WCSS on the y-axis.\nIdentify the bend (elbow) where WCSS decrease slows down sharply.\nLimitation: Datasets without distinct gaps or separations will yield smooth curves with no clear elbow.",
            "difficulty": "Medium"
        },
        {
            "id": "km_la_7",
            "question": "Explain standard initialization vs K-Means++.",
            "answer": "Standard initialization selects K centroids completely at random.\nRandom centroids can overlap or group together, leading to poor local WCSS minima.\nK-Means++ selects the first centroid randomly from the data points.\nSubsequent centroids are chosen probabilistically, favoring points further away from existing centroids.",
            "difficulty": "Medium"
        },
        {
            "id": "km_la_8",
            "question": "Explain how feature scaling affects K-Means clustering.",
            "answer": "K-Means relies on straight-line Euclidean distance calculations.\nUnscaled features with large numeric ranges will dominate distance calculations.\nFeatures with small ranges contribute virtually nothing to cluster assignments.\nStandardization ensures all features have equal weight by centering them around mean 0.",
            "difficulty": "Medium"
        },
        {
            "id": "km_la_9",
            "question": "Compare K-Means clustering and GMM using Expectation-Maximization.",
            "answer": "K-Means uses hard clustering, assigning each point to exactly one cluster.\nGMM uses soft clustering, assigning probabilities of belonging to each cluster.\nGMM fits ellipsoidal shapes by learning covariance, whereas K-Means assumes spherical boundaries.\nGMM handles overlapping clusters much better by computing soft variance distributions.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_la_10",
            "question": "Prove that K-Means must converge in a finite number of steps.",
            "answer": "There is a finite number of partitions of N points into K clusters (K^N).\nEach assignment and update step mathematically decreases or maintains the WCSS.\nSince WCSS cannot increase and partitions are finite, K-Means cannot cycle.\nTherefore, the algorithm is guaranteed to terminate and reach convergence.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_la_11",
            "question": "Describe the silhouette coefficient and how to interpret its range.",
            "answer": "Calculated as s(i) = (b(i)-a(i))/max(a(i),b(i)) for a point.\na(i) is the mean intra-cluster distance, and b(i) is the mean distance to the nearest other cluster.\nRanges from -1.0 (misclustered) to +1.0 (perfectly clustered and separated).\nValues near 0.0 indicate the point lies on the decision boundary between clusters.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_la_12",
            "question": "Analyze limitations of K-Means and alternative algorithms for complex shapes.",
            "answer": "Fails on rings, crescent shapes, and varying densities due to spherical bias.\nAlternatives: DBSCAN clusters arbitrary shapes based on local density.\nSpectral Clustering projects data to graph spaces; Kernel K-Means maps to higher dimensions.\nAgglomerative hierarchical clustering handles nested structures without assuming shapes.",
            "difficulty": "Difficult"
        }
    ],
    "numerical": [
        {
            "id": "km_num_1",
            "question": "Calculate the centroid for the points (1, 1) and (3, 3).",
            "solution": "Centroid = ((1+3)/2, (1+3)/2) = (2, 2)",
            "difficulty": "Easy"
        },
        {
            "id": "km_num_2",
            "question": "Calculate the centroid for the points (2, 4) and (6, 8).",
            "solution": "Centroid = ((2+6)/2, (4+8)/2) = (4, 6)",
            "difficulty": "Easy"
        },
        {
            "id": "km_num_3",
            "question": "Calculate the centroid for the four points (0,0), (0,2), (2,0), (2,2).",
            "solution": "Centroid = ((0+0+2+2)/4, (0+2+0+2)/4) = (1, 1)",
            "difficulty": "Easy"
        },
        {
            "id": "km_num_4",
            "question": "Calculate the WCSS contribution of a single point (2,3) assigned to a centroid at (2,1).",
            "solution": "WCSS = (2-2)^2 + (3-1)^2 = 0 + 4 = 4",
            "difficulty": "Easy"
        },
        {
            "id": "km_num_5",
            "question": "Calculate the Euclidean distance between points (1, 2) and (4, 6).",
            "solution": "Distance = sqrt((4-1)^2 + (6-2)^2) = sqrt(9 + 16) = 5",
            "difficulty": "Medium"
        },
        {
            "id": "km_num_6",
            "question": "Calculate the centroid of the three-dimensional points (1,1,1), (2,2,2), (3,3,3).",
            "solution": "Centroid = ((1+2+3)/3, (1+2+3)/3, (1+2+3)/3) = (2, 2, 2)",
            "difficulty": "Medium"
        },
        {
            "id": "km_num_7",
            "question": "Given WCSS values for K=2 (150), K=3 (50), K=4 (45). Determine the optimal K.",
            "solution": "Optimal K = 3 because WCSS drops sharply at K=3 and levels off at K=4.",
            "difficulty": "Medium"
        },
        {
            "id": "km_num_8",
            "question": "Calculate silhouette score for a point if mean intra-cluster distance a=2 and nearest-cluster distance b=6.",
            "solution": "s = (b - a) / max(a, b) = (6 - 2) / 6 = 4 / 6 = 0.67",
            "difficulty": "Medium"
        },
        {
            "id": "km_num_9",
            "question": "Calculate total WCSS for points (1,1), (2,2), (3,3) clustered around centroid (2,2).",
            "solution": "Centroid = (2,2). WCSS = ((1-2)^2+(1-2)^2) + ((2-2)^2+(2-2)^2) + ((3-2)^2+(3-2)^2) = 2 + 0 + 2 = 4",
            "difficulty": "Difficult"
        },
        {
            "id": "km_num_10",
            "question": "Calculate silhouette score for a point if mean intra-cluster distance a=5 and nearest-cluster distance b=2.",
            "solution": "s = (b - a) / max(a, b) = (2 - 5) / 5 = -3 / 5 = -0.60",
            "difficulty": "Difficult"
        },
        {
            "id": "km_num_11",
            "question": "Calculate WCSS of a dataset with points C1={(1,1)}, C2={(5,5)} and K=2.",
            "solution": "With K=2, centroids are at (1,1) and (5,5). Total WCSS = (1-1)^2+(1-1)^2 + (5-5)^2+(5-5)^2 = 0",
            "difficulty": "Difficult"
        },
        {
            "id": "km_num_12",
            "question": "K-Means clusters (0,0), (0,1), (10,10), (10,11) into 2 groups. Find final total WCSS.",
            "solution": "Group 1: (0,0),(0,1) -> centroid (0,0.5). WCSS1 = (0-0)^2+(0-0.5)^2 + (0-0)^2+(1-0.5)^2 = 0.5. Group 2: (10,10),(10,11) -> centroid (10,10.5). WCSS2 = 0.5. Total WCSS = WCSS1 + WCSS2 = 1.0",
            "difficulty": "Difficult"
        }
    ],
    "scenarios": [
        {
            "id": "km_sc_1",
            "title": "Market Segmentation",
            "context": "A retail store has customer spending score and purchase frequency data.",
            "tasks": [
                "Group customers using K-Means",
                "Establish marketing strategies for each cluster"
            ],
            "solution": "Cluster high-spend/high-freq (loyal), high-spend/low-freq (nurture), low-spend/high-freq (discount hunters).",
            "difficulty": "Easy"
        },
        {
            "id": "km_sc_2",
            "title": "Document Grouping",
            "context": "A library wants to group 10,000 text articles by word frequency columns.",
            "tasks": [
                "Construct TF-IDF matrix",
                "Apply K-Means to sort into folders"
            ],
            "solution": "Vectorize documents and apply K-Means to identify topic categories.",
            "difficulty": "Easy"
        },
        {
            "id": "km_sc_3",
            "title": "Image Color Quantization",
            "context": "An image has 16 million colors; we want to compress it to 16 colors.",
            "tasks": [
                "Represent colors as RGB points",
                "Cluster to 16 centroids and map pixels"
            ],
            "solution": "K-Means clusters RGB pixels; replacing each pixel color with the nearest centroid color compresses the image.",
            "difficulty": "Easy"
        },
        {
            "id": "km_sc_4",
            "title": "Retail Store Layout Optimization",
            "context": "A supermarket logs spatial coordinates of customer stops.",
            "tasks": [
                "Group stops into K hotspots",
                "Position popular items at centers"
            ],
            "solution": "Hotspot coordinates form clusters; place promotional items at centroid locations.",
            "difficulty": "Easy"
        },
        {
            "id": "km_sc_5",
            "title": "E-commerce RFM Analysis",
            "context": "An online retailer clusters users by Recency, Frequency, and Monetary metrics.",
            "tasks": [
                "Standardize RFM features",
                "Run K-Means and determine K via Elbow Method"
            ],
            "solution": "Standardization is crucial; the Elbow method finds optimal customer tiers.",
            "difficulty": "Medium"
        },
        {
            "id": "km_sc_6",
            "title": "Wireless Sensor Node Placement",
            "context": "100 sensors are distributed in a field; we need 5 cluster heads to collect data.",
            "tasks": [
                "Group sensor coordinates into 5 clusters",
                "Identify centroid positions as head locations"
            ],
            "solution": "Sensor coordinate centroids minimize transmission distance, maximizing battery life.",
            "difficulty": "Medium"
        },
        {
            "id": "km_sc_7",
            "title": "Sports Performance Evaluation",
            "context": "A football coach has player running speed, pass accuracy, and stamina scores.",
            "tasks": [
                "Cluster players into training categories",
                "Design customized fitness programs"
            ],
            "solution": "Clustering isolates groups (e.g. high-stamina/low-accuracy) for target training.",
            "difficulty": "Medium"
        },
        {
            "id": "km_sc_8",
            "title": "Highway Traffic Slowdown Detection",
            "context": "Sensors report traffic speed and density coordinates along a highway.",
            "tasks": [
                "Cluster readings to isolate low-speed groups",
                "Trigger automatic slowdown warning signs"
            ],
            "solution": "Low speed clusters identify active bottlenecks; warnings are triggered when points join this cluster.",
            "difficulty": "Medium"
        },
        {
            "id": "km_sc_9",
            "title": "Network Intrusion Analysis",
            "context": "Security system captures connection duration and packet count metrics.",
            "tasks": [
                "Cluster log points using standardized inputs",
                "Identify outliers with low silhouette score as anomalies"
            ],
            "solution": "Outliers and small clusters indicate unauthorized or anomalous traffic.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_sc_10",
            "title": "Warehouse Distribution Logistics",
            "context": "A shipping firm needs to locate 3 delivery hubs serving 1000 customer points.",
            "tasks": [
                "Model delivery coords and solve K-Means with K=3",
                "Verify if WCSS is minimized under varying routes"
            ],
            "solution": "Centroids serve as optimal warehouse coordinates, minimizing cumulative transit.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_sc_11",
            "title": "Genomic Expression Categorization",
            "context": "Cancer research lab tracks 5000 gene expression levels across 100 patients.",
            "tasks": [
                "Reduce features and cluster genes into groups",
                "Map co-expression pathways for cancer genes"
            ],
            "solution": "Clustering links genes with similar expression patterns, indicating shared biological functions.",
            "difficulty": "Difficult"
        },
        {
            "id": "km_sc_12",
            "title": "Seismic Activity Zone Mapping",
            "context": "Geologists log latitude, longitude, and depth coordinates of earthquakes.",
            "tasks": [
                "Cluster seismic events to identify active fault lines",
                "Draw non-spherical hazard boundaries"
            ],
            "solution": "Seismic coordinates map active zones; DBSCAN can augment K-Means where faults are linear.",
            "difficulty": "Difficult"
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
    quiz: [],
    questionBank: {
    "mcqs": [
        {
            "id": "pca_mcq_1",
            "question": "What does PCA stand for?",
            "options": [
                "Primary Component Assessment",
                "Principal Component Analysis",
                "Pattern Correlation Algorithm",
                "Predictive Classification Approach"
            ],
            "correctAnswer": 1,
            "solution": "PCA stands for Principal Component Analysis.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_mcq_2",
            "question": "What is the primary goal of PCA?",
            "options": [
                "Predict target labels",
                "Increase dataset dimensions",
                "Reduce dimensionality while preserving maximum variance",
                "Group similar data points"
            ],
            "correctAnswer": 2,
            "solution": "PCA projects high-dimensional data into a lower-dimensional space while retaining variance.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_mcq_3",
            "question": "In PCA, what do 'Principal Components' represent?",
            "options": [
                "The original features",
                "The directions of maximum variance",
                "The data row indices",
                "Outliers in the dataset"
            ],
            "correctAnswer": 1,
            "solution": "Principal Components are new orthogonal axes capturing maximum variance.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_mcq_4",
            "question": "Is PCA a supervised or unsupervised learning technique?",
            "options": [
                "Supervised",
                "Unsupervised"
            ],
            "correctAnswer": 1,
            "solution": "PCA is unsupervised because it performs analysis without class labels.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_mcq_5",
            "question": "Why is centering data (mean=0) critical before applying PCA?",
            "options": [
                "To save computation memory",
                "To ensure the first component passes through the data centroid",
                "To remove negative numbers",
                "To normalize the labels"
            ],
            "correctAnswer": 1,
            "solution": "Without centering, covariance calculations would be biased by distance from the origin.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_mcq_6",
            "question": "If the first two components explain 95% of the variance, what is true?",
            "options": [
                "The dataset is 2D",
                "We can reduce the dimensions to 2 with minimal information loss",
                "The remaining 8 components contain 95% of information",
                "The PCA is incorrect"
            ],
            "correctAnswer": 1,
            "solution": "95% variance in 2 PCs means a 2D projection preserves almost all variance.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_mcq_7",
            "question": "What does an eigenvalue represent in PCA?",
            "options": [
                "Direction of the component",
                "Amount of variance captured by that component",
                "Number of original variables",
                "Scaling factor of the data"
            ],
            "correctAnswer": 1,
            "solution": "Eigenvalues quantify the amount of variance aligned with each corresponding eigenvector.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_mcq_8",
            "question": "Why is feature scaling crucial before applying PCA?",
            "options": [
                "To prevent variables with larger units/scales from dominating eigenvalues",
                "To convert text features to numbers",
                "To eliminate outliers",
                "To decrease sample count"
            ],
            "correctAnswer": 0,
            "solution": "PCA is scale-sensitive; features with large scales dominate the variance calculations.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_mcq_9",
            "question": "How would a Scree Plot help determine the components to retain?",
            "options": [
                "By plotting original feature correlation coefficients",
                "By finding the elbow where eigenvalues drop or level off",
                "By plotting the data points in a 2D grid",
                "By listing raw text descriptions"
            ],
            "correctAnswer": 1,
            "solution": "A Scree plot shows eigenvalues sorted by size. The elbow indicates the cutoff.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_mcq_10",
            "question": "How is SVD related to PCA?",
            "options": [
                "SVD is a classification technique",
                "PCA is computed via the SVD of the centered data matrix",
                "SVD is completely unrelated to PCA",
                "SVD only visualizes PCA output"
            ],
            "correctAnswer": 1,
            "solution": "SVD decomposes X directly, yielding the same components as eigen-decomposing the covariance matrix.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_mcq_11",
            "question": "For a dataset with N samples and D features, max PCs PCA can produce is:",
            "options": [
                "D",
                "N",
                "min(N-1, D)",
                "max(N, D)"
            ],
            "correctAnswer": 2,
            "solution": "PCA is constrained by data matrix rank, which is min(N-1, D) after centering.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_mcq_12",
            "question": "What is Kernel PCA used for?",
            "options": [
                "Dimensionality reduction for non-linear relationships",
                "Compressing text documents",
                "Accelerating computation of linear PCA",
                "Removing outliers from datasets"
            ],
            "correctAnswer": 0,
            "solution": "Kernel PCA maps data to a high-dimensional space where non-linear patterns become separable.",
            "difficulty": "Difficult"
        }
    ],
    "fillBlanks": [
        {
            "id": "pca_fb_1",
            "question": "PCA stands for Principal _____ Analysis.",
            "answer": "Component",
            "difficulty": "Easy"
        },
        {
            "id": "pca_fb_2",
            "question": "A _____ plot visualizes eigenvalues vs component index.",
            "answer": "scree",
            "difficulty": "Easy"
        },
        {
            "id": "pca_fb_3",
            "question": "PCA is an _____ learning algorithm since it doesn't use target labels.",
            "answer": "unsupervised",
            "difficulty": "Easy"
        },
        {
            "id": "pca_fb_4",
            "question": "In PCA, we project data along directions of maximum _____.",
            "answer": "variance",
            "difficulty": "Easy"
        },
        {
            "id": "pca_fb_5",
            "question": "Principal components are _____ to each other, meaning they are uncorrelated.",
            "answer": "orthogonal",
            "difficulty": "Medium"
        },
        {
            "id": "pca_fb_6",
            "question": "Before applying PCA, it is mandatory to _____ the data (subtract the mean).",
            "answer": "center",
            "difficulty": "Medium"
        },
        {
            "id": "pca_fb_7",
            "question": "An _____ represents the variance magnitude for its component.",
            "answer": "eigenvalue",
            "difficulty": "Medium"
        },
        {
            "id": "pca_fb_8",
            "question": "Standardizing features prevents variables with large _____ from dominating PCA.",
            "answer": "scales",
            "difficulty": "Medium"
        },
        {
            "id": "pca_fb_9",
            "question": "The sum of all eigenvalues of the covariance matrix equals the total _____ of the variables.",
            "answer": "variance",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_fb_10",
            "question": "PCA is often computed via SVD, which stands for Singular Value _____.",
            "answer": "Decomposition",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_fb_11",
            "question": "To capture non-linear dimensions, _____ PCA is applied.",
            "answer": "Kernel",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_fb_12",
            "question": "The eigenvectors of the covariance matrix represent the _____ of the principal components.",
            "answer": "directions",
            "difficulty": "Difficult"
        }
    ],
    "matchFollowing": [
        {
            "id": "pca_mf_1",
            "term": "PCA",
            "definition": "Principal Component Analysis",
            "answer": "PCA",
            "difficulty": "Easy"
        },
        {
            "id": "pca_mf_2",
            "term": "Variance",
            "definition": "Spread of data points along an axis",
            "answer": "Variance",
            "difficulty": "Easy"
        },
        {
            "id": "pca_mf_3",
            "term": "Scree Plot",
            "definition": "Graph showing eigenvalues for components",
            "answer": "Scree Plot",
            "difficulty": "Easy"
        },
        {
            "id": "pca_mf_4",
            "term": "Centering",
            "definition": "Subtracting mean to center data at origin",
            "answer": "Centering",
            "difficulty": "Easy"
        },
        {
            "id": "pca_mf_5",
            "term": "Eigenvalue",
            "definition": "Variance magnitude captured by a component",
            "answer": "Eigenvalue",
            "difficulty": "Medium"
        },
        {
            "id": "pca_mf_6",
            "term": "Eigenvector",
            "definition": "Direction vector of a principal component",
            "answer": "Eigenvector",
            "difficulty": "Medium"
        },
        {
            "id": "pca_mf_7",
            "term": "Orthogonal",
            "definition": "At right angles, ensuring zero correlation",
            "answer": "Orthogonal",
            "difficulty": "Medium"
        },
        {
            "id": "pca_mf_8",
            "term": "Loadings",
            "definition": "Correlation between original features and PCs",
            "answer": "Loadings",
            "difficulty": "Medium"
        },
        {
            "id": "pca_mf_9",
            "term": "SVD",
            "definition": "Singular Value Decomposition matrix solver",
            "answer": "SVD",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_mf_10",
            "term": "Kernel PCA",
            "definition": "Non-linear dimensionality reduction",
            "answer": "Kernel PCA",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_mf_11",
            "term": "Covariance Matrix",
            "definition": "Captures joint linear variability of features",
            "answer": "Covariance Matrix",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_mf_12",
            "term": "Reconstruction Error",
            "definition": "Information lost when projecting back to high-D",
            "answer": "Reconstruction Error",
            "difficulty": "Difficult"
        }
    ],
    "trueFalse": [
        {
            "id": "pca_tf_1",
            "question": "PCA is a supervised machine learning algorithm.",
            "answer": false,
            "explanation": "PCA is unsupervised; it operates entirely without needing labels.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_tf_2",
            "question": "PCA can be used to compress datasets by reducing dimensions.",
            "answer": true,
            "explanation": "PCA reduces features while retaining most information, compressing data.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_tf_3",
            "question": "Centering the data means setting its mean to zero.",
            "answer": true,
            "explanation": "Centering subtracts the mean of each feature from all its data points.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_tf_4",
            "question": "PCA increases the total dimensions of the input dataset.",
            "answer": false,
            "explanation": "PCA reduces dimensions, it does not increase them.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_tf_5",
            "question": "Feature standardization is optional if features have similar units.",
            "answer": true,
            "explanation": "If variables have similar units and ranges, standardization is not strictly required.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_tf_6",
            "question": "The second principal component is orthogonal to the first component.",
            "answer": true,
            "explanation": "All principal components are orthogonal (uncorrelated) to each other.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_tf_7",
            "question": "An eigenvalue of 0.5 explains more variance than an eigenvalue of 1.2.",
            "answer": false,
            "explanation": "Higher eigenvalues represent larger variance captured.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_tf_8",
            "question": "PCA preserves the exact original features of the dataset.",
            "answer": false,
            "explanation": "PCA extracts new features as linear combinations; original features are transformed.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_tf_9",
            "question": "The maximum number of components PCA can generate is bounded by features D and samples N.",
            "answer": true,
            "explanation": "The maximum components is min(N-1, D) due to centering rank constraints.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_tf_10",
            "question": "Kernel PCA maps data into a higher-dimensional space to solve linear problems.",
            "answer": true,
            "explanation": "Kernel PCA uses the kernel trick to perform non-linear dimensionality reduction.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_tf_11",
            "question": "The trace of the covariance matrix is equal to the sum of its eigenvalues.",
            "answer": true,
            "explanation": "Trace (sum of variances) is preserved under orthogonal rotation (eigen decomposition).",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_tf_12",
            "question": "PCA is highly robust to large outliers in the dataset.",
            "answer": false,
            "explanation": "PCA uses variance (squared deviations), making it sensitive to outliers.",
            "difficulty": "Difficult"
        }
    ],
    "shortAnswers": [
        {
            "id": "pca_sa_1",
            "question": "What is the main goal of PCA?",
            "answer": "To reduce the dimensionality of a dataset while preserving as much variance as possible.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_sa_2",
            "question": "Why is PCA called unsupervised?",
            "answer": "It analyzes the variance in features without using labels or target categories.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_sa_3",
            "question": "What is a Scree Plot?",
            "answer": "A line plot of the eigenvalues of principal components, used to determine the number of components to keep.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_sa_4",
            "question": "What does PC stand for in data analysis?",
            "answer": "Principal Component.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_sa_5",
            "question": "Why must data be centered before PCA?",
            "answer": "To align the origin with the data center, making covariance calculations mathematically valid.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_sa_6",
            "question": "Define eigenvectors and eigenvalues in PCA context.",
            "answer": "Eigenvectors represent PC directions; eigenvalues represent variance magnitude along those directions.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_sa_7",
            "question": "What does orthogonal mean in PCA?",
            "answer": "Components are at 90 degrees to each other, ensuring they are linearly uncorrelated.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_sa_8",
            "question": "Why standardize features before running PCA?",
            "answer": "To prevent features with large numeric scales from dominating the covariance matrix and eigenvalues.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_sa_9",
            "question": "Explain SVD and its relation to PCA.",
            "answer": "Singular Value Decomposition factorizes data matrix X directly: X = U*S*V^T. The columns of V are the principal components.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_sa_10",
            "question": "How does Kernel PCA work?",
            "answer": "It uses kernel functions to project data into a higher-dimensional space where non-linear patterns become linear.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_sa_11",
            "question": "How do you calculate explained variance ratio?",
            "answer": "By dividing each component's eigenvalue by the sum of all eigenvalues.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_sa_12",
            "question": "What is reconstruction error in PCA?",
            "answer": "The squared distance between the original data points and their projection reconstructed from fewer PCs.",
            "difficulty": "Difficult"
        }
    ],
    "longAnswers": [
        {
            "id": "pca_la_1",
            "question": "Explain the step-by-step pipeline of applying PCA to a raw dataset.",
            "answer": "Subtract feature averages to center the dataset around origin 0.\nStandardize features so each has a unit variance of 1.\nCalculate the joint Covariance Matrix across all standardized variables.\nApply Eigen Decomposition to compute eigenvalues and corresponding eigenvectors.\nSelect the top K eigenvectors corresponding to the largest eigenvalues.\nProject the original dataset points along these selected direction vectors.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_la_2",
            "question": "Describe the difference between feature selection and feature extraction.",
            "answer": "Feature selection retains a subset of original variables without changing them.\nFeature extraction combines original variables to create completely new coordinate axes.\nPCA is feature extraction because it constructs new linear combinations (Principal Components).\nSelection preserves variable meanings, whereas extraction captures variance efficiency.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_la_3",
            "question": "What is centering and why is it mandatory for PCA?",
            "answer": "Centering shifts all features by subtracting their coordinate average.\nIt ensures the data centroid is placed exactly at the coordinate origin.\nThis step is mandatory for valid covariance matrix calculations.\nWithout centering, the first component would point towards the centroid instead of the max variance direction.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_la_4",
            "question": "Explain how a Scree Plot is read to select principal components.",
            "answer": "Plot the eigenvalues on the y-axis against their component index on the x-axis.\nEigenvalues indicate the absolute variance explained by each corresponding component.\nIdentify the 'elbow' bend where the eigenvalue curve drops and levels off.\nKeep only the principal components situated before the elbow bend.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_la_5",
            "question": "Explain how eigenvalues represent variance in PCA.",
            "answer": "Each eigenvalue quantifies the spread magnitude (variance) along its corresponding eigenvector.\nThe sum of all eigenvalues represents the total variance contained in the dataset.\nDividing a component's eigenvalue by the total sum yields its explained variance ratio.\nComponents with larger eigenvalues are prioritized as they capture the dominant patterns.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_la_6",
            "question": "Discuss the importance of scale and why scaling is critical before PCA.",
            "answer": "PCA identifies direction axes that maximize data projection variance.\nUnscaled variables with large units (e.g. Salary) exhibit artificially high variance values.\nFeatures with small ranges (e.g. age) contribute virtually nothing to eigenvalues unless scaled.\nStandardization ensures all features are evaluated on an equal scale.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_la_7",
            "question": "Describe the mathematical concept of orthogonality in PCs.",
            "answer": "Orthogonality requires principal components to be perpendicular to each other in vector space.\nThis ensures the dot product of any two component direction vectors is exactly zero.\nIt guarantees that different principal components capture completely independent patterns.\nIt prevents redundant joint correlations from being recorded multiple times.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_la_8",
            "question": "Discuss how PCA is used in preprocessing and its benefits.",
            "answer": "PCA reduces feature counts, mitigating model overfitting.\nIt decreases computation times by projecting variables into lower-dimensional spaces.\nIt filters out noise by discarding low-eigenvalue components.\nIt resolves multicollinearity by replacing correlated variables with independent PCs.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_la_9",
            "question": "Detail the Singular Value Decomposition (SVD) approach to PCA.",
            "answer": "SVD factorizes the centered data matrix: X = U * S * V^T.\nColumns of V represent the principal component direction vectors (eigenvectors).\nSingular values in diagonal matrix S relate directly to eigenvalues.\nSVD is numerically more stable than computing the covariance matrix explicitly.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_la_10",
            "question": "Compare PCA and Linear Discriminant Analysis (LDA).",
            "answer": "PCA is unsupervised, maximizing total variance without target class labels.\nLDA is supervised, maximizing category differences using target labels.\nLDA maximizes between-class variance relative to within-class variance.\nPCA finds principal variance axes, while LDA finds classification boundary axes.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_la_11",
            "question": "Discuss Kernel PCA, the kernel trick, and its applications.",
            "answer": "Kernel PCA projects non-linear datasets into higher dimensions where patterns become separable.\nIt applies the kernel trick to perform linear PCA in this high-D space without explicit mapping.\nCommon kernel functions include Radial Basis Function (RBF), polynomial, and sigmoid.\nIt is widely used for curved manifolds, non-linear denoising, and complex pattern classification.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_la_12",
            "question": "Derive why eigenvectors of the covariance matrix yield direction axes maximizing variance.",
            "answer": "The projection variance of data X on direction u is u^T * C * u.\nWe maximize u^T * C * u subject to the length constraint u^T * u = 1.\nThe Lagrange formulation is: L(u, lambda) = u^T * C * u - lambda * (u^T * u - 1).\nTaking the gradient and setting to zero yields: C * u = lambda * u (the eigenvector equation).",
            "difficulty": "Difficult"
        }
    ],
    "numerical": [
        {
            "id": "pca_num_1",
            "question": "If PC1 explains 70% and PC2 explains 20% variance, calculate total explained variance.",
            "solution": "Total = 70% + 20% = 90%",
            "difficulty": "Easy"
        },
        {
            "id": "pca_num_2",
            "question": "If total variance is 10 and PC1 eigenvalue is 6, calculate PC1 explained variance ratio.",
            "solution": "Ratio = 6 / 10 = 60%",
            "difficulty": "Easy"
        },
        {
            "id": "pca_num_3",
            "question": "Calculate the mean-centered values for feature vector [2, 4, 6].",
            "solution": "Mean = (2+4+6)/3 = 4. Centered vector = [2-4, 4-4, 6-4] = [-2, 0, 2]",
            "difficulty": "Easy"
        },
        {
            "id": "pca_num_4",
            "question": "A dataset has 4 features. Find the maximum possible number of principal components.",
            "solution": "Max components = D = 4.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_num_5",
            "question": "Eigenvalues are 4.0, 1.0, 0.5, 0.5. Find components needed to capture 80% variance.",
            "solution": "Total variance = 4+1+0.5+0.5 = 6.0. PC1 captures 4/6 = 66.7%. PC1+PC2 capture (4+1)/6 = 5/6 = 83.3%. Thus, 2 components are needed.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_num_6",
            "question": "If eigenvalues are [3, 2, 1], find cumulative explained variance ratio of top two PCs.",
            "solution": "Total = 6. Ratio = (3 + 2) / 6 = 5 / 6 = 83.33%",
            "difficulty": "Medium"
        },
        {
            "id": "pca_num_7",
            "question": "Given 2D covariance matrix with eigenvalues lambda1=8, lambda2=2. Calculate proportion of variance explained by PC2.",
            "solution": "Proportion = lambda2 / (lambda1 + lambda2) = 2 / (8 + 2) = 20%",
            "difficulty": "Medium"
        },
        {
            "id": "pca_num_8",
            "question": "For a centered data vector [2, -2], calculate its projection score along eigenvector [0.6, 0.8].",
            "solution": "Projection = (2 * 0.6) + (-2 * 0.8) = 1.2 - 1.6 = -0.4",
            "difficulty": "Medium"
        },
        {
            "id": "pca_num_9",
            "question": "A dataset has N=50 samples and D=100 features. Calculate max number of non-zero eigenvalues.",
            "solution": "Max eigenvalues = min(N-1, D) = min(49, 100) = 49.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_num_10",
            "question": "Compute covariance between centered variables X=[-1, 0, 1] and Y=[2, 0, -2] with N=3 samples.",
            "solution": "Cov = Sum(x_i * y_i)/(N-1) = ((-1*2) + (0*0) + (1*-2))/(3-1) = (-2 - 2)/2 = -2.0",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_num_11",
            "question": "Trace of 3D covariance matrix is 15. If lambda1=8 and lambda2=4, find lambda3.",
            "solution": "Sum of eigenvalues = Trace. 8 + 4 + lambda3 = 15 -> lambda3 = 3.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_num_12",
            "question": "Find reconstruction error squared for point [3, 4] projected onto PC1 vector [1, 0].",
            "solution": "Projection score = 3*1 + 4*0 = 3. Reconstructed point = 3*[1, 0] = [3, 0]. Error squared = (3-3)^2 + (4-0)^2 = 16.",
            "difficulty": "Difficult"
        }
    ],
    "scenarios": [
        {
            "id": "pca_sc_1",
            "title": "Satellite Image Compression",
            "context": "A climate satellite transmits 100 spectral bands; bandwidth is limited.",
            "tasks": [
                "Apply PCA to reduce channels to 3 components",
                "Verify details are preserved in RGB composite"
            ],
            "solution": "PCA compresses channels, letting RGB composites display maximum terrain variance.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_sc_2",
            "title": "Customer Behavior Visualization",
            "context": "An retail store tracks 50 product categories purchased by shoppers.",
            "tasks": [
                "Apply PCA to project shoppers into 2D",
                "Identify consumer segment clusters visually"
            ],
            "solution": "PCA maps 50 dimensions to 2D coordinates for scatter plot visualization.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_sc_3",
            "title": "Sensor Array Denoising",
            "context": "An industrial machine has 20 temperature sensors monitoring hot plates.",
            "tasks": [
                "Apply PCA to sensor readings",
                "Discard components with eigenvalues near zero to filter noise"
            ],
            "solution": "Low eigenvalues represent noise; reconstructing data from top PCs filters out sensor noise.",
            "difficulty": "Easy"
        },
        {
            "id": "pca_sc_4",
            "title": "Academic Grade Analysis",
            "context": "A school collects student scores across 15 subject exams.",
            "tasks": [
                "Run PCA to find main components of academic performance",
                "Assess if PC1 correlates with science vs arts"
            ],
            "solution": "PCA highlights major performance directions (e.g. quantitative vs language skills).",
            "difficulty": "Easy"
        },
        {
            "id": "pca_sc_5",
            "title": "E-commerce Recommendation Preprocessing",
            "context": "A merchant has a rating matrix of 100,000 users and 5,000 items.",
            "tasks": [
                "Standardize sparse matrix columns",
                "Apply PCA to reduce features before clustering users"
            ],
            "solution": "PCA reduces rating dimensions, preventing sparsity issues during clustering.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_sc_6",
            "title": "Biometric Face Recognition",
            "context": "A security gate matches photos (100x100 pixels = 10,000 features).",
            "tasks": [
                "Compute Eigenfaces using PCA on centered image arrays",
                "Represent images as projections on top 50 Eigenfaces"
            ],
            "solution": "Eigenfaces represent the principal components of face photos, making verification fast.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_sc_7",
            "title": "Financial Index Formulation",
            "context": "An investor wants to create a market index combining 10 volatile stocks.",
            "tasks": [
                "Calculate stock covariance matrix",
                "Use PC1 loadings to define stock index weights"
            ],
            "solution": "PC1 weights represent directions capturing maximum joint market movement.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_sc_8",
            "title": "Speech Feature Extraction",
            "context": "An audio controller records sound waves across 40 frequency bands.",
            "tasks": [
                "Apply PCA to frequency bands",
                "Use principal scores as input for speech classification"
            ],
            "solution": "PCA extracts independent frequency combinations, streamlining classifier networks.",
            "difficulty": "Medium"
        },
        {
            "id": "pca_sc_9",
            "title": "Medical Gene Expression Sorting",
            "context": "A clinic measures 20,000 gene levels across 50 tumor tissues.",
            "tasks": [
                "Verify PCA constraints where N (50) is smaller than D (20000)",
                "Compute top 10 components and map clinical survival rates"
            ],
            "solution": "PCA handles N < D cases; projecting to 10 components isolates patient survival predictors.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_sc_10",
            "title": "Industrial Turbine Fault Diagnosis",
            "context": "Vibration sensors capture non-linear harmonic oscillations.",
            "tasks": [
                "Apply Kernel PCA with RBF kernel",
                "Detect turbine fault anomalies in non-linear projection space"
            ],
            "solution": "Kernel PCA maps non-linear vibrations to linear boundaries, detecting faults easily.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_sc_11",
            "title": "Portfolio Risk Diversification",
            "context": "A mutual fund manages 200 assets and wants to analyze risk exposures.",
            "tasks": [
                "Decompose asset returns using PCA",
                "Identify major risk factors from eigenvalues"
            ],
            "solution": "Eigenvalues show risk factor magnitudes; index hedging filters out these top components.",
            "difficulty": "Difficult"
        },
        {
            "id": "pca_sc_12",
            "title": "Geological Core Sample Clustering",
            "context": "Geologists log mineral content data showing curved distributions.",
            "tasks": [
                "Compare linear PCA and Kernel PCA projections",
                "Select representation minimizing reconstruction loss"
            ],
            "solution": "Kernel PCA is chosen because curved mineral distributions exhibit non-linear correlations.",
            "difficulty": "Difficult"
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
    quiz: [],
    questionBank: {
    "mcqs": [
        {
            "id": "ap_mcq_1",
            "question": "What is the primary use of the Apriori algorithm?",
            "options": [
                "Clustering numerical datasets",
                "Association rule mining and frequent itemset discovery",
                "Predicting numerical targets",
                "Dimensionality reduction"
            ],
            "correctAnswer": 1,
            "solution": "Apriori mines relationships (association rules) in transaction databases.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_mcq_2",
            "question": "What does 'Support' measure in association rules?",
            "options": [
                "Probability of a rule being true",
                "Frequency of occurrence of an itemset in the database",
                "Correlation strength of items",
                "Number of unique items"
            ],
            "correctAnswer": 1,
            "solution": "Support measures the proportion of transactions containing the itemset.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_mcq_3",
            "question": "In the rule {Bread} -> {Butter}, what is {Bread} called?",
            "options": [
                "Consequent",
                "Antecedent",
                "Support",
                "Lift"
            ],
            "correctAnswer": 1,
            "solution": "The antecedent is the 'if' or prefix part of the rule.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_mcq_4",
            "question": "In the rule {Bread} -> {Butter}, what is {Butter} called?",
            "options": [
                "Antecedent",
                "Consequent",
                "Confidence",
                "Conviction"
            ],
            "correctAnswer": 1,
            "solution": "The consequent is the 'then' or suffix part of the rule.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_mcq_5",
            "question": "If {Bread, Milk} is infrequent, what does the Apriori Principle state?",
            "options": [
                "{Bread, Milk, Butter} must be frequent",
                "{Bread, Milk, Butter} must be infrequent",
                "It has exactly 50% support",
                "The rule confidence is zero"
            ],
            "correctAnswer": 1,
            "solution": "Downward Closure: Supersets of infrequent itemsets must be infrequent.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_mcq_6",
            "question": "What is the key difference between Support and Confidence?",
            "options": [
                "Support is itemset frequency; Confidence is conditional rule probability",
                "Support measures rules; Confidence measures data size",
                "Confidence is always higher than Support",
                "Support only applies to single items"
            ],
            "correctAnswer": 0,
            "solution": "Support is overall frequency; Confidence is the probability of Y given X.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_mcq_7",
            "question": "What does the 'Prune' step do in Apriori?",
            "options": [
                "Deletes database records",
                "Removes candidates whose subsets are not frequent",
                "Merges small itemsets",
                "Sorts items alphabetically"
            ],
            "correctAnswer": 1,
            "solution": "Pruning uses downward closure to eliminate non-viable candidates early.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_mcq_8",
            "question": "A Lift value greater than 1.0 indicates:",
            "options": [
                "Negative correlation between items",
                "Positive correlation (bought together more than expected)",
                "No relationship between items",
                "The rule is invalid"
            ],
            "correctAnswer": 1,
            "solution": "Lift > 1 means items occur together more than if they were independent.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_mcq_9",
            "question": "Why does Apriori generate candidates step-by-step instead of all at once?",
            "options": [
                "To save memory by pruning non-viable combinations early",
                "Because databases can only scan one item at a time",
                "To make outputs human-readable",
                "Because large itemset confidence is always zero"
            ],
            "correctAnswer": 0,
            "solution": "Step-by-step candidate generation prevents exponential search space explosion.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_mcq_10",
            "question": "What is the 'rare item problem' in association rule mining?",
            "options": [
                "Rare items are ignored by database scans",
                "A uniform support threshold misses interesting rules of rare but valuable items",
                "Rare items increase candidate sizes exponentially",
                "Lift cannot be computed for rare items"
            ],
            "correctAnswer": 1,
            "solution": "High min_support misses rare items, while low min_support generates too many candidates.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_mcq_11",
            "question": "How does the FP-Growth algorithm improve upon Apriori?",
            "options": [
                "By running on multiple database threads",
                "By using a compressed in-memory tree to avoid candidate generation",
                "It requires zero database scans",
                "It handles continuous variables directly"
            ],
            "correctAnswer": 1,
            "solution": "FP-Growth compresses transactions into an FP-Tree, mining frequent itemsets without candidate generation.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_mcq_12",
            "question": "Which metric evaluates directional dependence and is infinity for exception-free rules?",
            "options": [
                "Lift",
                "Confidence",
                "Conviction",
                "Support"
            ],
            "correctAnswer": 2,
            "solution": "Conviction measures directional dependence and becomes infinity if confidence is 1.",
            "difficulty": "Difficult"
        }
    ],
    "fillBlanks": [
        {
            "id": "ap_fb_1",
            "question": "Apriori is used for frequent _____ mining.",
            "answer": "itemset",
            "difficulty": "Easy"
        },
        {
            "id": "ap_fb_2",
            "question": "Confidence(X->Y) = Support(X U Y) / Support(_____).",
            "answer": "X",
            "difficulty": "Easy"
        },
        {
            "id": "ap_fb_3",
            "question": "In the rule X -> Y, X is the antecedent and Y is the _____.",
            "answer": "consequent",
            "difficulty": "Easy"
        },
        {
            "id": "ap_fb_4",
            "question": "A customer receipt containing items is called a _____.",
            "answer": "transaction",
            "difficulty": "Easy"
        },
        {
            "id": "ap_fb_5",
            "question": "The _____ principle states that supersets of infrequent itemsets must be infrequent.",
            "answer": "Apriori/Pruning",
            "difficulty": "Medium"
        },
        {
            "id": "ap_fb_6",
            "question": "_____ measures how much more often items occur together than if independent.",
            "answer": "Lift",
            "difficulty": "Medium"
        },
        {
            "id": "ap_fb_7",
            "question": "The candidate generation phase consists of the Join step and the _____ step.",
            "answer": "Prune",
            "difficulty": "Medium"
        },
        {
            "id": "ap_fb_8",
            "question": "Market _____ Analysis studies product associations in shopping carts.",
            "answer": "Basket",
            "difficulty": "Medium"
        },
        {
            "id": "ap_fb_9",
            "question": "FP-Growth improves on Apriori by avoiding _____ generation.",
            "answer": "candidate",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_fb_10",
            "question": "A uniform support threshold leads to the _____ item problem.",
            "answer": "rare",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_fb_11",
            "question": "The conditional probability of Y given X in rules is called _____.",
            "answer": "confidence",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_fb_12",
            "question": "_____ compares the expected incorrect predictions to actual occurrences.",
            "answer": "Conviction",
            "difficulty": "Difficult"
        }
    ],
    "matchFollowing": [
        {
            "id": "ap_mf_1",
            "term": "Support",
            "definition": "Frequency of itemset in transactions",
            "answer": "Support",
            "difficulty": "Easy"
        },
        {
            "id": "ap_mf_2",
            "term": "Confidence",
            "definition": "Conditional probability of rule being true",
            "answer": "Confidence",
            "difficulty": "Easy"
        },
        {
            "id": "ap_mf_3",
            "term": "Antecedent",
            "definition": "The 'if' part of the rule",
            "answer": "Antecedent",
            "difficulty": "Easy"
        },
        {
            "id": "ap_mf_4",
            "term": "Consequent",
            "definition": "The 'then' part of the rule",
            "answer": "Consequent",
            "difficulty": "Easy"
        },
        {
            "id": "ap_mf_5",
            "term": "Lift",
            "definition": "Ratio of joint support to independent support",
            "answer": "Lift",
            "difficulty": "Medium"
        },
        {
            "id": "ap_mf_6",
            "term": "Prune Step",
            "definition": "Eliminating candidate itemsets using closure",
            "answer": "Prune Step",
            "difficulty": "Medium"
        },
        {
            "id": "ap_mf_7",
            "term": "Join Step",
            "definition": "Merging frequent (k-1) sets to form k-candidates",
            "answer": "Join Step",
            "difficulty": "Medium"
        },
        {
            "id": "ap_mf_8",
            "term": "Market Basket",
            "definition": "Retail shopping cart association analysis",
            "answer": "Market Basket",
            "difficulty": "Medium"
        },
        {
            "id": "ap_mf_9",
            "term": "FP-Growth",
            "definition": "Tree-based candidate-free mining algorithm",
            "answer": "FP-Growth",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_mf_10",
            "term": "Downward Closure",
            "definition": "Subsets of frequent itemsets must be frequent",
            "answer": "Downward Closure",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_mf_11",
            "term": "Conviction",
            "definition": "Directional rule independence ratio",
            "answer": "Conviction",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_mf_12",
            "term": "Rare Item Problem",
            "definition": "Difficulty mining rare but high-value associations",
            "answer": "Rare Item Problem",
            "difficulty": "Difficult"
        }
    ],
    "trueFalse": [
        {
            "id": "ap_tf_1",
            "question": "Apriori is used to group data points into circular clusters.",
            "answer": false,
            "explanation": "Apriori is for association rule mining, not numerical clustering.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_tf_2",
            "question": "Support measures how often the rule antecedent and consequent appear together.",
            "answer": true,
            "explanation": "Support is the transaction count containing both divided by total transactions.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_tf_3",
            "question": "In the rule Milk -> Bread, Milk is the antecedent.",
            "answer": true,
            "explanation": "The item on the left side of the arrow is the antecedent.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_tf_4",
            "question": "Association rule mining requires a labeled classification target.",
            "answer": false,
            "explanation": "It is an unsupervised technique used to find associations in transaction logs.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_tf_5",
            "question": "If itemset {A, B} is infrequent, the itemset {A, B, C} can still be frequent.",
            "answer": false,
            "explanation": "Apriori Principle: no superset of an infrequent itemset can be frequent.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_tf_6",
            "question": "Confidence(X -> Y) is always equal to Confidence(Y -> X).",
            "answer": false,
            "explanation": "Confidence is conditional probability: P(Y|X) is not necessarily P(X|Y).",
            "difficulty": "Medium"
        },
        {
            "id": "ap_tf_7",
            "question": "A Lift value of 1.0 indicates that the items are independent.",
            "answer": true,
            "explanation": "Lift = 1 means occurrences are independent; they appear together as expected by chance.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_tf_8",
            "question": "Apriori requires scanning the database only twice.",
            "answer": false,
            "explanation": "Apriori scans the database at each pass k to count supports for candidates.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_tf_9",
            "question": "The candidate generation step in Apriori creates an exponential search space.",
            "answer": true,
            "explanation": "For d items, there are 2^d possible itemsets; candidate pruning prevents full calculation.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_tf_10",
            "question": "FP-Growth requires generating candidate itemsets in memory.",
            "answer": false,
            "explanation": "FP-Growth builds a compressed FP-Tree in memory to mine frequent sets directly without candidate generation.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_tf_11",
            "question": "A uniform support threshold handles rare items effectively.",
            "answer": false,
            "explanation": "Uniform support misses rare high-value rules or creates too many candidates.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_tf_12",
            "question": "Conviction is sensitive to rule direction, unlike Lift.",
            "answer": true,
            "explanation": "Conviction measures directional rule strength; Lift is symmetric.",
            "difficulty": "Difficult"
        }
    ],
    "shortAnswers": [
        {
            "id": "ap_sa_1",
            "question": "What is Apriori used for?",
            "answer": "For mining frequent itemsets and learning association rules in databases.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_sa_2",
            "question": "Define Support in association mining.",
            "answer": "The fraction of transactions in the database that contain the given itemset.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_sa_3",
            "question": "Identify antecedent and consequent in rule X -> Y.",
            "answer": "X is the antecedent (if part) and Y is the consequent (then part).",
            "difficulty": "Easy"
        },
        {
            "id": "ap_sa_4",
            "question": "What is a transaction in market basket data?",
            "answer": "An individual record of purchase containing a list of items bought together.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_sa_5",
            "question": "State the Apriori Principle.",
            "answer": "All non-empty subsets of a frequent itemset must also be frequent (downward closure).",
            "difficulty": "Medium"
        },
        {
            "id": "ap_sa_6",
            "question": "What is Confidence in association rules?",
            "answer": "The conditional probability that a transaction contains Y given it contains X: Support(X U Y)/Support(X).",
            "difficulty": "Medium"
        },
        {
            "id": "ap_sa_7",
            "question": "What is Lift and its interpretation?",
            "answer": "Lift measures rule strength: Support(X U Y) / (Support(X) * Support(Y)). Lift > 1 means positive association.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_sa_8",
            "question": "Describe the join step.",
            "answer": "Combining frequent (k-1)-itemsets with themselves to form potential frequent k-itemset candidates.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_sa_9",
            "question": "Explain the prune step in Apriori.",
            "answer": "Eliminating candidates whose (k-1)-subsets are not frequent, avoiding support counting scans.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_sa_10",
            "question": "How does FP-Growth avoid candidate generation?",
            "answer": "By compressing transactions into an FP-Tree and mining patterns directly from tree paths.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_sa_11",
            "question": "What is the rare item problem?",
            "answer": "The difficulty of choosing a single support threshold that finds rare items without overloading candidates.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_sa_12",
            "question": "Define Conviction.",
            "answer": "Conviction(X->Y) = (1 - Support(Y)) / (1 - Confidence(X->Y)), measuring rule dependency.",
            "difficulty": "Difficult"
        }
    ],
    "longAnswers": [
        {
            "id": "ap_la_1",
            "question": "Explain the general workflow of the Apriori algorithm.",
            "answer": "Scan the database to find frequent 1-itemsets that meet min_support.\nJoin frequent (k-1)-itemsets to generate potential k-itemset candidates.\nPrune candidates that have infrequent subsets using the downward closure property.\nScan transaction records to count actual occurrences of remaining candidates.\nRetain candidates meeting min_support; repeat the loop for k+1 size.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_la_2",
            "question": "Describe Market Basket Analysis and its business value.",
            "answer": "MBA studies associations between products bought together in transactions.\nIt optimizes product placements by positioning associated items near each other.\nIt guides retail marketing managers in building discounted product bundles.\nIt increases cross-selling revenue through targeted purchase recommendations.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_la_3",
            "question": "Detail the role of minimum support and minimum confidence thresholds.",
            "answer": "Minimum support filters out rare item combos, focusing on statistically significant pairs.\nMinimum confidence filters out weak rules that lack predictive conditional probability.\nSetting appropriate thresholds balances coverage against rule quality.\nHigh thresholds yield fewer, stronger rules; low thresholds can generate too much noise.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_la_4",
            "question": "Explain the difference between antecedent and consequent in association rules.",
            "answer": "The antecedent is the item or itemset that is found in the 'if' part of the rule.\nThe consequent is the item or itemset that is found in the 'then' part of the rule.\nRules are directional; {Milk} -> {Bread} does not imply {Bread} -> {Milk}.\nThe antecedent represents the condition, and the consequent represents the prediction.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_la_5",
            "question": "Detail the Apriori Principle and how it reduces candidate size.",
            "answer": "Downward Closure states all subsets of a frequent itemset must be frequent.\nConversely, if a subset is infrequent, any of its supersets must be infrequent.\nIt allows candidate k-itemsets to be pruned without scanning database records.\nThis pruning step prevents exponential search space explosion during generation.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_la_6",
            "question": "Compare Support, Confidence, and Lift metrics.",
            "answer": "Support measures the frequency of an itemset in the entire database.\nConfidence measures the conditional probability that Y occurs given X has occurred.\nLift compares joint support to independent support, indicating correlation direction.\nLift > 1 implies positive correlation, whereas Lift = 1 indicates independence.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_la_7",
            "question": "Explain the Join and Prune steps with candidate generation.",
            "answer": "Join joins frequent L_(k-1) with L_(k-1) to create candidate C_k.\nMatching first k-2 items guarantees unique and valid merges.\nPrune checks all subsets of candidate C_k of size k-1.\nCandidates containing any infrequent subsets are immediately deleted from C_k.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_la_8",
            "question": "Discuss database scans in Apriori and computational bottlenecks.",
            "answer": "Apriori requires scanning transaction records at each level k to calculate support counts.\nThis introduces massive disk read operations for large databases.\nCandidate count scales exponentially with item count, overloading CPU memory.\nThese bottlenecks make standard Apriori struggle on huge transaction datasets.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_la_9",
            "question": "Explain the FP-Growth algorithm and how it constructs the FP-Tree.",
            "answer": "Reads transactions to sort items by frequency, discarding infrequent ones.\nBuilds a compressed tree structure in memory containing sorted paths of items.\nMines frequent itemsets directly from the FP-Tree paths without generating candidates.\nIt completely avoids the expensive candidate generation bottleneck of Apriori.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_la_10",
            "question": "Discuss the rare item problem and multi-support solutions.",
            "answer": "A single min_support threshold ignores rare, high-value items like luxury goods.\nLowering the global support threshold floods the results with trivial frequent items.\nSolution: MSApriori allows defining individual minimum support limits for different items.\nThis preserves rare, interesting rules without generating excessive candidates.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_la_11",
            "question": "Detail Conviction and compare it with Lift and Confidence.",
            "answer": "Conviction(X->Y) = (1 - Support(Y)) / (1 - Confidence(X->Y)).\nIt evaluates directional rule strength, unlike the symmetric Lift metric.\nIt equals infinity for exception-free rules (confidence = 1).\nValues close to 1 indicate the items occur together purely by random chance.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_la_12",
            "question": "Analyze candidate generation bottleneck and optimizations.",
            "answer": "Candidate size explosions overload CPU memory during candidate join steps.\nOptimized via Partitioning: frequent itemsets must be frequent in at least one partition.\nOptimized via Sampling: evaluate candidate patterns on random database samples.\nOptimized via transaction reduction, filtering inactive items in later passes.",
            "difficulty": "Difficult"
        }
    ],
    "numerical": [
        {
            "id": "ap_num_1",
            "question": "In 1000 transactions, Support(Milk,Diaper)=150, Support(Milk)=300. Calculate Confidence(Milk -> Diaper).",
            "solution": "Confidence = Support(Milk,Diaper) / Support(Milk) = 150 / 300 = 50%",
            "difficulty": "Easy"
        },
        {
            "id": "ap_num_2",
            "question": "If Support(B,M)=0.25, Support(B)=0.4, Support(M)=0.5, calculate Lift(B -> M).",
            "solution": "Lift = 0.25 / (0.4 * 0.5) = 0.25 / 0.20 = 1.25",
            "difficulty": "Easy"
        },
        {
            "id": "ap_num_3",
            "question": "Support(A)=0.1, Support(B)=0.2, Support(A U B)=0.05. Find joint support percentage.",
            "solution": "Joint Support = 0.05 = 5%",
            "difficulty": "Easy"
        },
        {
            "id": "ap_num_4",
            "question": "A store has 500 transactions. Itemset {Bread} appears in 250. Calculate Support(Bread).",
            "solution": "Support = 250 / 500 = 50%",
            "difficulty": "Easy"
        },
        {
            "id": "ap_num_5",
            "question": "If rule A -> B has Confidence=80% and Support(A)=20%, calculate Support(A U B).",
            "solution": "Confidence = Support(A U B)/Support(A) -> 0.80 = Support(A U B)/0.20 -> Support(A U B) = 0.16 = 16%",
            "difficulty": "Medium"
        },
        {
            "id": "ap_num_6",
            "question": "If Support(A)=0.5, Support(B)=0.4, Support(A U B)=0.2. Calculate Lift(A -> B).",
            "solution": "Lift = 0.2 / (0.5 * 0.4) = 0.2 / 0.20 = 1.0",
            "difficulty": "Medium"
        },
        {
            "id": "ap_num_7",
            "question": "Calculate Confidence(Y -> X) if Support(X)=0.6, Support(Y)=0.3, and Support(X U Y)=0.15.",
            "solution": "Confidence = Support(X U Y) / Support(Y) = 0.15 / 0.3 = 50%",
            "difficulty": "Medium"
        },
        {
            "id": "ap_num_8",
            "question": "A database has 2000 transactions. Itemset C appears in 20. Calculate Support(C) and determine if frequent if min_support=2%.",
            "solution": "Support = 20 / 2000 = 1%. Since 1% < 2%, it is infrequent.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_num_9",
            "question": "Database has 5000 transactions. Support(X)=100, Support(Y)=150, Support(X,Y)=50. Calculate Lift(X -> Y).",
            "solution": "Sup(X)=100/5000=0.02. Sup(Y)=150/5000=0.03. Sup(X,Y)=50/5000=0.01. Lift = 0.01 / (0.02 * 0.03) = 16.67",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_num_10",
            "question": "In 10,000 transactions, Support(A)=20%, Support(B)=30%, Support(A,B)=8%. Calculate Lift and Confidence of A -> B.",
            "solution": "Confidence = 0.08 / 0.20 = 40%. Lift = 0.08 / (0.2 * 0.3) = 1.33",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_num_11",
            "question": "If Confidence(A -> B) = 80%, Support(A) = 30%, and Support(B) = 40%. Calculate Conviction(A -> B).",
            "solution": "Conviction = (1 - Support(B)) / (1 - Confidence(A -> B)) = (1 - 0.40) / (1 - 0.80) = 0.60 / 0.20 = 3.0",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_num_12",
            "question": "If Lift(A -> B) = 2.0, Support(A) = 20%, Support(B) = 30%. Calculate Confidence(A -> B).",
            "solution": "Lift = Support(A U B) / (Support(A)*Support(B)) -> 2.0 = Support(A U B)/(0.20*0.30) -> Support(A U B) = 0.12. Confidence = Support(A U B)/Support(A) = 0.12/0.20 = 60%",
            "difficulty": "Difficult"
        }
    ],
    "scenarios": [
        {
            "id": "ap_sc_1",
            "title": "Supermarket Bread and Butter Association",
            "context": "A grocer wants to see if customers buying bread also buy butter.",
            "tasks": [
                "Collect daily transaction receipts",
                "Identify rules matching Bread -> Butter"
            ],
            "solution": "Bread and butter appear together in 20% of receipts. Confidence of rule is 75%.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_sc_2",
            "title": "Fast Food Combo Design",
            "context": "A restaurant manager wants to create a combo meal based on popular item pairs.",
            "tasks": [
                "Analyze POS receipt logs",
                "Find two-item frequent sets with high support"
            ],
            "solution": "Apriori finds {Burger, Fries} is the most frequent itemset. Introduce a combo meal.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_sc_3",
            "title": "Pharmacy Cross-selling",
            "context": "A pharmacy wants to recommend complementary health products.",
            "tasks": [
                "Scan prescription receipts",
                "Generate rules for OTC medications"
            ],
            "solution": "Apriori links {Cough Syrup} -> {Tissues} (conf=85%). Position them next to each other.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_sc_4",
            "title": "Movie Streaming Recommendations",
            "context": "A streaming platform analyzes watch history playlists.",
            "tasks": [
                "Group movies viewed in single sessions",
                "Apply Apriori to suggest next titles"
            ],
            "solution": "Mining associates Action Film A -> Action Film B with high lift, triggering auto-play recommendations.",
            "difficulty": "Easy"
        },
        {
            "id": "ap_sc_5",
            "title": "Retail Store Product Placement Strategy",
            "context": "A retail store manager wants to improve cross-selling across 500,000 transactions.",
            "tasks": [
                "Apply Apriori with min_support=2% and min_confidence=50%",
                "Use Lift to identify strongest associations"
            ],
            "solution": "Rule {Chips} -> {Beer} has high lift (3.5). Bundle offers or place them near each other.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_sc_6",
            "title": "E-commerce Frequently Bought Together",
            "context": "An online bookstore wants to automate cart suggestions.",
            "tasks": [
                "Analyze transaction logs from the past month",
                "Recommend items with Lift > 1.5"
            ],
            "solution": "{Python Book} -> {Data Science Handbook} has high lift, recommending the handbook at checkout.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_sc_7",
            "title": "App Store Bundle Offers",
            "context": "An app store wants to package utility apps into bundles.",
            "tasks": [
                "Identify apps commonly downloaded together",
                "Set bundle discount pricing"
            ],
            "solution": "Apriori finds {Calendar, Task Manager} frequent. Bundle them for 20% off.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_sc_8",
            "title": "Library Recommendation System",
            "context": "A library wants to suggest books to check out next.",
            "tasks": [
                "Analyze historical student checkout files",
                "Generate rules using min_support=0.5%"
            ],
            "solution": "Link {Calculus I} -> {Physics I} (conf=70%). Recommend Physics I during Calculus checkouts.",
            "difficulty": "Medium"
        },
        {
            "id": "ap_sc_9",
            "title": "Website User Navigation Optimization",
            "context": "An e-commerce site tracks user browsing clicks.",
            "tasks": [
                "Analyze frequent co-browsing categories",
                "Identify layout improvements to speed checkout"
            ],
            "solution": "{View Shoes} -> {View Socks} indicates category links are needed on the landing page.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_sc_10",
            "title": "Credit Card Fraud Pattern Detection",
            "context": "A bank wants to detect transaction chains of cloned cards.",
            "tasks": [
                "Group transactions by card ID",
                "Apply Apriori to merchant categories"
            ],
            "solution": "Rapid sequential transactions at merchant A then merchant B with high lift trigger fraud alerts.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_sc_11",
            "title": "Surgical Supply Optimization",
            "context": "A hospital manages operating room surgical packages.",
            "tasks": [
                "Analyze frequent itemsets of surgical instruments per surgery",
                "Standardize packages to prevent waste"
            ],
            "solution": "Mining associates forceps and clamps per procedure, pre-packaging them to reduce prep time.",
            "difficulty": "Difficult"
        },
        {
            "id": "ap_sc_12",
            "title": "Automated Code Completion Suggestion",
            "context": "An IDE wants to recommend imported libraries.",
            "tasks": [
                "Analyze import lines across 10,000 source files",
                "Generate recommendations based on rules"
            ],
            "solution": "Mining imports finds {pandas, numpy} -> {matplotlib} (conf=90%), auto-completing matplotlib.",
            "difficulty": "Difficult"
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
