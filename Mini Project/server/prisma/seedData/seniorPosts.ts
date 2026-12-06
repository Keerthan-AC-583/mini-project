/**
 * Sample posts written by the demo senior accounts. They give the TF-IDF search and the
 * "related posts" feature real text to work with (the original demo posts all share the same sentence).
 *
 * Authors are demo seniors from the project dataset (matched by e-mail); companies are the fictional
 * ones from the dataset. Every post ends with DEMO_TAG so it is clear that this is sample content;
 * the search service strips that tag before building the TF-IDF vectors.
 */
export interface SeedPost {
  author: string;
  title: string;
  content: string;
  postType:
    | 'PLACEMENT_EXPERIENCE'
    | 'INTERNSHIP_EXPERIENCE'
    | 'PROJECT_SHOWCASE'
    | 'CODING_MILESTONE'
    | 'ACADEMIC_NOTES'
    | 'CAREER_ADVICE';
  companyName?: string;
  jobRole?: string;
  recruitmentYear?: number;
  daysAgo: number;
}

export const DEMO_TAG = ' [DEMO POST - sample content for the mini project]';

const divya = 'divya.hegde@bmsce-demo.example';
const deepika = 'deepika.shenoy@bmsce-demo.example';
const aditya = 'aditya.joshi@bmsce-demo.example';
const pooja = 'pooja.patil@bmsce-demo.example';
const nikhil = 'nikhil.bhat@bmsce-demo.example';
const shruti = 'shruti.menon@bmsce-demo.example';
const rahul = 'rahul.gowda@bmsce-demo.example';
const kavya = 'kavya.prasad@bmsce-demo.example';
const siddharth = 'siddharth.naik@bmsce-demo.example';
const aishwarya = 'aishwarya.pillai@bmsce-demo.example';
const manoj = 'manoj.kumar@bmsce-demo.example';
const vikram = 'vikram.shetty@bmsce-demo.example';

export const SENIOR_POSTS: SeedPost[] = [
  // ---- Machine learning / AI
  {
    author: divya,
    title: 'Machine learning internship: what I actually worked on',
    content:
      'During my machine learning internship I cleaned messy customer data with pandas, trained classification models in scikit-learn and tracked experiments with MLflow. Most of the time went into feature engineering and model evaluation, not fancy algorithms. Learn Python, statistics and SQL first, then build two end-to-end projects before you apply.',
    postType: 'INTERNSHIP_EXPERIENCE',
    companyName: 'Elvara Neural Works',
    jobRole: 'Machine Learning Intern',
    recruitmentYear: 2021,
    daysAgo: 3,
  },
  {
    author: deepika,
    title: 'Movie recommender using TF-IDF and cosine similarity',
    content:
      'For my mini project I built a content-based movie recommender. Each movie description is converted into a TF-IDF vector and cosine similarity finds the most similar movies. It needs only Python and scikit-learn, trains in seconds and is easy to explain in a viva. Adding stop-word removal and stemming improved the results a lot.',
    postType: 'PROJECT_SHOWCASE',
    daysAgo: 5,
  },
  {
    author: divya,
    title: 'How to start machine learning in your third semester',
    content:
      'Start with Python and NumPy, then take an online machine learning course to learn regression and classification. Practise on Kaggle datasets, write short notes on every algorithm and publish your notebooks on GitHub. One good data science project matters more than ten certificates.',
    postType: 'CAREER_ADVICE',
    daysAgo: 8,
  },
  {
    author: deepika,
    title: 'Deep learning project ideas for your final year',
    content:
      'Good final year deep learning projects are plant disease detection with a CNN, sentiment analysis of product reviews with an LSTM and a chatbot for college FAQs using a transformer. Use transfer learning so you can train on a laptop or a free Colab GPU, and always report accuracy, precision and recall on a held-out test set.',
    postType: 'PROJECT_SHOWCASE',
    daysAgo: 12,
  },
  {
    author: divya,
    title: 'NLP basics: tokenization, stemming and TF-IDF explained',
    content:
      'Natural language processing starts with cleaning text: lowercase it, split it into tokens, remove stop words and stem every word. TF-IDF then gives each word a weight: term frequency says how often a word appears in a document, and inverse document frequency lowers the weight of words that appear everywhere. Cosine similarity compares two weighted vectors.',
    postType: 'ACADEMIC_NOTES',
    daysAgo: 15,
  },

  // ---- Web development
  {
    author: aditya,
    title: 'Full stack project with React, Node.js and PostgreSQL: lessons learned',
    content:
      'I built a hostel complaint portal with React, Node.js, Express and PostgreSQL. Plan your database schema and API routes before writing the user interface, add JWT authentication early and write a few API tests. Recruiters asked more about my database design and error handling than about the CSS.',
    postType: 'PROJECT_SHOWCASE',
    daysAgo: 4,
  },
  {
    author: aditya,
    title: 'REST API design checklist for interviews',
    content:
      'Use nouns for resources, HTTP verbs for actions and proper status codes: 200, 201, 400, 401, 403, 404 and 500. Add pagination, input validation and rate limiting, version your API and never return password hashes. Be ready to explain authentication versus authorization, and PUT versus PATCH.',
    postType: 'ACADEMIC_NOTES',
    daysAgo: 10,
  },
  {
    author: aditya,
    title: 'How to deploy your MERN project for free',
    content:
      'Host the React frontend on Vercel or Netlify, the Node.js backend on Render and the MongoDB database on the Atlas free tier. Keep secrets in environment variables, enable CORS only for your frontend URL and add a live demo link and screenshots to your README and resume.',
    postType: 'CAREER_ADVICE',
    daysAgo: 18,
  },

  // ---- Cloud / DevOps
  {
    author: pooja,
    title: 'Docker and Kubernetes in one weekend: a student roadmap',
    content:
      'On day one learn images, containers, volumes and docker compose by containerizing a small Node.js app. On day two learn pods, deployments, services and ingress on a local minikube cluster. DevOps interviews often ask how a request travels from the browser to a pod.',
    postType: 'ACADEMIC_NOTES',
    daysAgo: 6,
  },
  {
    author: pooja,
    title: 'CI/CD pipeline with GitHub Actions for your mini project',
    content:
      'Set up a GitHub Actions workflow that installs dependencies, runs your tests and builds a Docker image on every push. Deploy automatically to a cloud server when the main branch passes. A working CI/CD pipeline shows recruiters that you understand automation and teamwork.',
    postType: 'PROJECT_SHOWCASE',
    daysAgo: 14,
  },
  {
    author: pooja,
    title: 'AWS Cloud Practitioner: how I prepared in three weeks',
    content:
      'I studied the core services (EC2, S3, IAM, RDS, VPC and Lambda), watched a full exam course and solved practice tests every evening. The exam checks concepts like the shared responsibility model and pricing, not commands. Use the free tier to launch an instance and host a static website.',
    postType: 'CODING_MILESTONE',
    daysAgo: 22,
  },

  // ---- Security
  {
    author: nikhil,
    title: 'Capture the flag for beginners: how to start',
    content:
      'Capture the flag contests teach cybersecurity through puzzles in web exploitation, cryptography, reverse engineering and forensics. Start on beginner platforms, learn Linux commands and basic networking and write a short report for every challenge you solve. Join the college security club for team events.',
    postType: 'CODING_MILESTONE',
    daysAgo: 9,
  },
  {
    author: nikhil,
    title: 'Web security basics every developer must know',
    content:
      'Learn the OWASP top ten: SQL injection, cross site scripting, CSRF, broken authentication and insecure direct object references. Always use parameterized queries, hash passwords with bcrypt, validate and escape user input and set secure HTTP headers. Security questions are common in backend interviews.',
    postType: 'ACADEMIC_NOTES',
    daysAgo: 20,
  },

  // ---- Mobile / embedded / data
  {
    author: shruti,
    title: 'Flutter vs React Native for a college project',
    content:
      'Flutter gives smooth animations and one codebase for Android and iOS but needs Dart. React Native lets you reuse your JavaScript and React knowledge. For a mini project pick the framework whose language you already know, and focus on a real problem, offline support and a clean user interface.',
    postType: 'CAREER_ADVICE',
    daysAgo: 11,
  },
  {
    author: shruti,
    title: 'Publishing my first Android app on the Play Store',
    content:
      'My bus pass tracker app took six weeks to build and two weeks to get approved. You need a developer account, a privacy policy, screenshots and a signed release build. Test on real phones, handle poor networks gracefully and collect user feedback before the first release.',
    postType: 'PROJECT_SHOWCASE',
    daysAgo: 25,
  },
  {
    author: rahul,
    title: 'IoT home monitoring project using ESP32 and MQTT',
    content:
      'I built a room temperature and humidity monitor with an ESP32 microcontroller, a DHT22 sensor and MQTT messages to a dashboard. Embedded projects teach hardware debugging, power management and communication protocols such as I2C, UART and Wi-Fi. Document your circuit diagram carefully.',
    postType: 'PROJECT_SHOWCASE',
    daysAgo: 16,
  },
  {
    author: kavya,
    title: 'SQL joins and window functions: interview cheat sheet',
    content:
      'Revise inner, left, right and full joins with small tables, then practise GROUP BY, HAVING and subqueries. Window functions such as ROW_NUMBER, RANK and LAG are asked in data engineer and analyst interviews. Also revise indexing, normalization up to third normal form and ACID transactions for DBMS rounds.',
    postType: 'ACADEMIC_NOTES',
    daysAgo: 7,
  },
  {
    author: manoj,
    title: 'Data analyst interview experience: Excel, SQL and dashboards',
    content:
      'There were three rounds: an online test on SQL and aptitude, a technical round on SQL queries, Excel pivot tables and a Power BI dashboard case study, and a short HR discussion. Practise on real datasets, explain insights in simple language and be ready to justify every chart you build.',
    postType: 'PLACEMENT_EXPERIENCE',
    companyName: 'CrestWave Analytics',
    jobRole: 'Data Analyst',
    recruitmentYear: 2025,
    daysAgo: 13,
  },
  {
    author: kavya,
    title: 'ETL pipeline project using Python and Apache Airflow',
    content:
      'I extracted data from public APIs, cleaned it with pandas, loaded it into PostgreSQL and scheduled everything with Apache Airflow. Data engineering recruiters like projects with data quality checks, logging and retries. Draw the pipeline architecture and add a README that explains every task.',
    postType: 'PROJECT_SHOWCASE',
    daysAgo: 24,
  },
  {
    author: siddharth,
    title: 'Software testing career: manual vs automation with Selenium',
    content:
      'Start with manual testing basics: test cases, bug reports and the testing life cycle. Then learn automation with Selenium, Java or Python and a framework like TestNG or PyTest. QA interviews ask about regression testing, API testing with Postman and how you would test a login page.',
    postType: 'CAREER_ADVICE',
    daysAgo: 19,
  },

  // ---- Placements, DSA and core subjects
  {
    author: aishwarya,
    title: 'Software development engineer interview at BluePeak Systems',
    content:
      'The process had an online assessment with two DSA problems, two technical interviews on arrays, trees, dynamic programming and system design basics, and an HR round. Think aloud while coding, discuss time complexity and test your solution with edge cases. Mock interviews with friends helped me the most.',
    postType: 'PLACEMENT_EXPERIENCE',
    companyName: 'BluePeak Systems',
    jobRole: 'Software Development Engineer (SDE)',
    recruitmentYear: 2024,
    daysAgo: 2,
  },
  {
    author: aishwarya,
    title: 'DSA roadmap: how I solved 400 problems before placements',
    content:
      'Start with arrays, strings and hashing, then move to linked lists, stacks, queues, trees, graphs and dynamic programming. Solve problems topic by topic, revise the patterns every weekend and track your mistakes in a notebook. One hour every day beats long irregular sessions.',
    postType: 'CODING_MILESTONE',
    daysAgo: 17,
  },
  {
    author: aishwarya,
    title: 'System design basics for freshers',
    content:
      'Learn how load balancers, caching, database sharding, message queues and CDNs work. Practise designing a URL shortener, a chat application and a notification service. Interviewers expect you to ask clarifying questions, estimate traffic, discuss trade-offs and draw a simple architecture diagram.',
    postType: 'ACADEMIC_NOTES',
    daysAgo: 21,
  },
  {
    author: aishwarya,
    title: 'Resume tips that got me shortlisted',
    content:
      'Keep your resume to one page, highlight two or three strong projects with measurable impact and list your skills honestly. Add GitHub and LinkedIn links, use action verbs and avoid long paragraphs. Ask a senior to review it before every campus drive and tailor it to the job role.',
    postType: 'CAREER_ADVICE',
    daysAgo: 1,
  },
  {
    author: siddharth,
    title: 'Operating systems quick revision: scheduling, deadlocks and paging',
    content:
      'Revise scheduling algorithms such as FCFS, SJF and round robin, the four conditions for deadlock, the banker algorithm and paging with page replacement policies. Semaphores and mutex locks are favourite interview topics. Draw small diagrams while explaining, it shows clear understanding.',
    postType: 'ACADEMIC_NOTES',
    daysAgo: 26,
  },
  {
    author: siddharth,
    title: 'Computer networks interview questions: TCP, UDP and HTTP',
    content:
      'Be ready to explain the OSI and TCP/IP layers, the TCP three-way handshake, the difference between TCP and UDP, DNS resolution and what happens when you type a URL in the browser. Know HTTP methods, status codes and the basics of HTTPS and TLS.',
    postType: 'ACADEMIC_NOTES',
    daysAgo: 28,
  },
  {
    author: nikhil,
    title: 'Open source contribution for beginners: your first pull request',
    content:
      'Pick a project with the label good first issue, read the contributing guide, fork the repository and fix a small bug or improve the documentation. Write clear commit messages and respond politely to review comments. An accepted pull request looks great on a resume.',
    postType: 'CODING_MILESTONE',
    daysAgo: 30,
  },
  {
    author: vikram,
    title: 'Group discussion and HR round preparation',
    content:
      'The group discussion topic was artificial intelligence and jobs. Speak early, stay polite, support your points with examples and summarise at the end. In the HR round they asked about strengths, weaknesses, relocation and why Fyrnet Data. Prepare honest stories from your projects and teamwork.',
    postType: 'PLACEMENT_EXPERIENCE',
    companyName: 'Fyrnet Data',
    jobRole: 'Associate Software Engineer',
    recruitmentYear: 2021,
    daysAgo: 23,
  },
  {
    author: kavya,
    title: 'Internship hunting: cold emails and LinkedIn messages that worked',
    content:
      'Write a short email with your name, college, two projects and your GitHub link and send it to engineers and recruiters on LinkedIn. Follow up politely after one week. Startups reply faster than big companies, and a good internship often leads to a pre placement offer.',
    postType: 'CAREER_ADVICE',
    daysAgo: 27,
  },
  {
    author: deepika,
    title: 'Competitive programming for beginners: from Codeforces to ICPC',
    content:
      'Start with Codeforces division three contests, learn binary search, greedy algorithms, prefix sums and graph basics, and upsolve every problem you could not solve. Join the ICPC team practice at college. Competitive programming sharpens problem solving and helps in coding rounds.',
    postType: 'CODING_MILESTONE',
    daysAgo: 29,
  },
];
