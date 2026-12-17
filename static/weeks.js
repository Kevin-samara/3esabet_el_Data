// بيانات الأسابيع السبعة — مأخوذة من الكراسة. عدّل أي نص هنا وستتغير الصفحة مباشرة.
const PROJECT = {
  author: "" // اكتب اسمك هنا ليظهر أعلى الصفحة (اتركه فارغًا لإخفائه)
};

const WEEKS = [
  {
    n: 1, hours: 5, title: "Python & NumPy",
    role: "دراسة أساسيات Python ومكتبة NumPy، والتدرّب على إنشاء المصفوفات وإجراء العمليات الحسابية عليها، تمهيدًا لاستخدام البيانات في التحليل.",
    tasks: ["مراجعة أساسيات Python اللازمة للمشروع", "Tuples و Dictionaries", "Data Type Conversion", "Functions و Lambda Functions", "If Statements", "مصفوفات NumPy والعمليات عليها"],
    skills: ["Python Fundamentals", "Functions", "Lambda", "NumPy Arrays", "Array Manipulation"],
    problem: "صعوبة في التعامل مع المصفوفات وإجراء العمليات عليها.",
    solution: "تطبيق أمثلة عملية والتدرّب على العمليات المختلفة.",
    resources: ["كورس Python / Data Science", "NumPy Documentation"],
    lang: "python",
    code: `import numpy as np

# Create an array
numbers = np.array([10, 20, 30, 40, 50])

# Basic operations
print(numbers + 5)
print(numbers * 2)

# Mean and maximum
print(numbers.mean())
print(numbers.max())

# Array dimensions
print(numbers.shape)`
  },
  {
    n: 2, hours: 6, title: "Pandas & DataFrames",
    role: "التعرف على مكتبة Pandas واستخدامها لقراءة Dataset والتعامل مع البيانات، واختيار الصفوف والأعمدة، وإجراء العمليات الأساسية عليها.",
    tasks: ["التعرف على مكتبة Pandas", "Pickle", "Series و DataFrame", "قراءة ملفات CSV", "فحص الـ DataFrame", "اختيار الأعمدة والصفوف", "فلترة البيانات"],
    skills: ["Pandas Library", "DataFrame", "Data Selection", "Data Filtering", "Reading CSV Files"],
    problem: "صعوبة في اختيار البيانات باستخدام loc و iloc والتعامل مع DataFrame.",
    solution: "التطبيق على بيانات مختلفة حتى اتضح الفرق: loc بالاسم، و iloc بالموقع.",
    resources: ["Kaggle Pandas", "Pandas Documentation"],
    lang: "python",
    code: `import pandas as pd

# Read dataset
df = pd.read_csv("employee.csv")

# Display data
print(df.head())

# Dataset information
print(df.info())

# Statistical summary
print(df.describe())

# Select columns
print(df[["Age", "MonthlyIncome"]])

# Select rows
print(df.loc[0:5])

# Filter employees
high_income = df[df["MonthlyIncome"] > 5000]
print(high_income)`
  },
  {
    n: 3, hours: 6, title: "Data Processing & Visualization",
    role: "تنظيف وتجهيز البيانات وتحليلها باستخدام Pandas، وإنشاء رسومات بيانية تساعد على فهم البيانات واكتشاف الأنماط والعلاقات.",
    tasks: ["معالجة البيانات (Data Processing)", "التعامل مع القيم الناقصة", "فحص القيم المكررة وحذفها", "GroupBy وتجميع البيانات", "Matplotlib والرسومات المتعددة", "Bar Chart"],
    skills: ["Data Cleaning", "Data Processing", "GroupBy", "Matplotlib", "Data Visualization", "Data Interpretation"],
    problem: "صعوبة في اختيار الرسومات المناسبة وفهم نتائج التحليل.",
    solution: "تجربة أنواع مختلفة من الرسوم البيانية ومقارنة النتائج.",
    resources: ["Matplotlib Tutorials", "Seaborn"],
    lang: "python",
    code: `# Check missing values
print(df.isnull().sum())

# Check duplicates
print(df.duplicated().sum())

# Remove duplicates
df = df.drop_duplicates()

# Group by department
department_data = df.groupby("Department")["MonthlyIncome"].mean()
print(department_data)

# Plot Bar Chart
import matplotlib.pyplot as plt
department_data.plot(kind="bar")
plt.title("Average Salary by Department")
plt.xlabel("Department")
plt.ylabel("Average Monthly Income")
plt.tight_layout()
plt.show()`
  },
  {
    n: 4, hours: 6, title: "Machine Learning",
    role: "دراسة أساسيات Machine Learning والتعرف على خوارزميات التصنيف، وتطبيقها على البيانات لبناء نموذج يتوقع النتيجة.",
    tasks: ["Scikit-learn والمفاهيم الأساسية", "Linear و Logistic Regression", "KNN و Decision Tree", "Random Forest و SVM", "تقسيم البيانات: Train / Test", "مقاييس التقييم"],
    skills: ["Machine Learning Fundamentals", "Classification", "Model Training", "Train-Test Split", "Model Evaluation", "Scikit-learn"],
    problem: "صعوبة في فهم الفرق بين الخوارزميات واختيار الموديل المناسب.",
    solution: "تجربة أكثر من خوارزمية ومقارنة نتائجها باستخدام Evaluation Metrics.",
    resources: ["Scikit-learn Documentation", "محاضرات 37–44 من الكورس"],
    note: "نستخدم Precision و Recall و F1-score وليس Accuracy وحدها، لأن الفئات غير متوازنة.",
    lang: "python",
    code: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix

# Load data
df = pd.read_csv("employee.csv")

# Target
X = df.drop(columns=["Attrition", "EmployeeNumber"])
y = df["Attrition"].map({"Yes": 1, "No": 0})

# Identify columns
numeric_cols = X.select_dtypes(include="number").columns
categorical_cols = X.select_dtypes(exclude="number").columns

# Same preprocessing for every model
preprocess = ColumnTransformer([
    ("num", Pipeline([("imputer", SimpleImputer(strategy="median")),
                      ("scaler", StandardScaler())]), numeric_cols),
    ("cat", Pipeline([("imputer", SimpleImputer(strategy="most_frequent")),
                      ("onehot", OneHotEncoder(handle_unknown="ignore"))]), categorical_cols),
])

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=42)

models = {
    "Logistic Regression": LogisticRegression(max_iter=1000),
    "Random Forest": RandomForestClassifier(n_estimators=200, random_state=42),
}

for name, model in models.items():
    clf = Pipeline([("prep", preprocess), ("model", model)])
    clf.fit(X_train, y_train)
    pred = clf.predict(X_test)
    print(name)
    print(classification_report(y_test, pred))
    print(confusion_matrix(y_test, pred))`
  },
  {
    n: 5, hours: 6, title: "Frontend: HTML & CSS",
    role: "دراسة أساسيات Frontend Development وتصميم واجهة أولية للمشروع باستخدام HTML و CSS.",
    tasks: ["هيكل صفحة HTML", "العناوين والفقرات والجداول والفورم", "الألوان والخلفيات", "Margin و Padding", "تخطيط الصفحة: CSS Grid و Flexbox", "Responsive Design و Media Queries"],
    skills: ["HTML5", "CSS3", "Page Structure", "Flexbox & Grid", "Responsive Design", "UI Design"],
    problem: "صعوبة في ترتيب عناصر الصفحة وتنسيقها.",
    solution: "استخدام Flexbox و Grid والتطبيق العملي.",
    resources: ["The Web Front End Learning Guide (Udemy)"],
    lang: "css",
    code: `.cards {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 20px;
}

.card {
    background: white;
    padding: 25px;
    border-radius: 12px;
    box-shadow: 0 2px 10px #00000010;
}

@media (max-width: 600px) {
    .cards {
        grid-template-columns: 1fr;
    }
}`
  },
  {
    n: 6, hours: 6, title: "JavaScript & Interactive Dashboard",
    role: "إضافة التفاعل إلى الواجهة باستخدام JavaScript، وربط البيانات المستخرجة من مرحلة التحليل بعناصر الصفحة والرسوم البيانية.",
    tasks: ["المتغيرات وأنواع البيانات", "الشروط والحلقات", "Arrays و Objects و Functions", "DOM Manipulation و Events", "Bootstrap: Cards و Grid", "Chart.js"],
    skills: ["JavaScript Fundamentals", "DOM Manipulation", "Event Handling", "Bootstrap", "Chart.js", "Interactive Dashboard"],
    problem: "صعوبة في ربط بيانات Python بعناصر JavaScript والرسوم البيانية.",
    solution: "تجهيز البيانات بصيغة JSON واستخدامها داخل الصفحة.",
    resources: ["Udemy Frontend Course", "Chart.js Documentation"],
    note: "الأرقام في هذا الكود أمثلة توضيحية لشكل الكود وليست نتائج تحليل حقيقية.",
    lang: "javascript",
    code: `const employeeData = {
    totalEmployees: 1470,
    attritionRate: 16.1,
    departments: ["Sales", "R&D", "HR"],
    employees: [446, 961, 63]
};

// Display statistics
document.getElementById("totalEmployees")
    .textContent = employeeData.totalEmployees;

document.getElementById("attritionRate")
    .textContent = employeeData.attritionRate + "%";

// Create chart
const ctx = document.getElementById("departmentChart");

new Chart(ctx, {
    type: "bar",
    data: {
        labels: employeeData.departments,
        datasets: [{ label: "Employees", data: employeeData.employees }]
    },
    options: { responsive: true }
});`
  },
  {
    n: 7, hours: 5, title: "Final Project & Integration",
    role: "ربط نتائج تحليل البيانات ومخرجات موديلات Machine Learning بواجهة تفاعلية، ثم اختبار المشروع وتوثيق جميع مراحله ورفعه على GitHub.",
    tasks: ["دمج نتائج التحليل مع الواجهة", "دمج الموديلات وعرض مقاييس التقييم", "الرسوم البيانية و Statistics Cards", "اختبار جميع العناصر وإصلاح الأخطاء", "تنظيم الملفات", "الرفع على GitHub وكتابة Documentation"],
    skills: ["Machine Learning Integration", "Frontend Development", "Data Visualization", "Testing & Debugging", "Project Documentation", "GitHub"],
    problem: "صعوبة في دمج نتائج التحليل والموديل مع واجهة العرض.",
    solution: "في هذه النسخة تُنشر الموديلات كـ REST APIs، والصفحة تتواصل معها عبر Backend وسيط وتعرض النتيجة.",
    resources: ["GitHub Documentation", "Chart.js", "Scikit-learn"],
    lang: "javascript",
    code: `// app.js: the page sends the form values to the backend,
// and the backend forwards them to the model's API.
const res = await api(\`/models/\${state.current}/call\`, {
    method: "POST",
    body: JSON.stringify({
        method: op.method,   // "POST"
        path: op.path,       // "/predict"
        query, path_params, body
    })
});
renderResult(box, res);     // status, time, prediction, chart`
  }
];
