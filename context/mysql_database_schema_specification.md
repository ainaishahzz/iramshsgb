# MySQL Database Schema (`irams_db` on XAMPP)

## 1. Entity Overview (9 Core Tables)
Reports and Dashboard statistics are **derived dynamically** via SQL aggregations (`COUNT`, `GROUP BY`, `SUM`) and are not stored as separate physical tables.

1. `users`
2. `complaint_categories`
3. `assets`
4. `complaints` (Central Entity)
5. `complaint_allocations`
6. `complaint_progress`
7. `complaint_feedback`
8. `complaint_resolutions`
9. `complaint_monitoring`

## 2. Physical Table Definitions (SQL DDL Reference)

```sql
CREATE DATABASE IF NOT EXISTS irams_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE irams_db;

-- 1. Users Table
CREATE TABLE users (
  User_ID INT AUTO_INCREMENT PRIMARY KEY,
  Name VARCHAR(150) NOT NULL,
  Department VARCHAR(100) NOT NULL,
  Position_Grade VARCHAR(100) NOT NULL,
  Contact_Number VARCHAR(20) NOT NULL,
  Extension_Number VARCHAR(20),
  Work_Location VARCHAR(150) NOT NULL,
  Login_ID VARCHAR(100) NOT NULL UNIQUE,
  Password VARCHAR(255) NOT NULL,
  Account_Type ENUM('USER', 'IT_STAFF', 'CONTRACTOR') NOT NULL DEFAULT 'USER',
  Created_At DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Complaint Categories Table
CREATE TABLE complaint_categories (
  Category_ID INT AUTO_INCREMENT PRIMARY KEY,
  Category_Name VARCHAR(100) NOT NULL,
  Category_Description TEXT
);

-- 3. Assets Table
CREATE TABLE assets (
  Asset_ID INT AUTO_INCREMENT PRIMARY KEY,
  Asset_Type VARCHAR(100) NOT NULL,
  Serial_Number VARCHAR(100) NOT NULL,
  Asset_Code VARCHAR(100) NOT NULL UNIQUE,
  Asset_Location VARCHAR(150) NOT NULL,
  Device_ID VARCHAR(100),
  IP_Address VARCHAR(45),
  Contract_Coverage_Status ENUM('Under Contract', 'KKM Asset', 'Out of Contract') DEFAULT 'Under Contract'
);

-- 4. Complaints Table (Central Table)
CREATE TABLE complaints (
  Complaint_ID INT AUTO_INCREMENT PRIMARY KEY,
  Reference_No VARCHAR(30) NOT NULL UNIQUE,
  User_ID INT NOT NULL,
  Category_ID INT NOT NULL,
  Asset_ID INT NULL,
  Complaint_Date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Application_Name VARCHAR(150) NULL,
  Problem_Description TEXT NOT NULL,
  Complaint_Location VARCHAR(150) NOT NULL,
  Current_Status ENUM('Open', 'Assigned to Contractor', 'In Progress', 'In Monitoring', 'Completed', 'Closed', 'Cancelled') NOT NULL DEFAULT 'Open',
  FOREIGN KEY (User_ID) REFERENCES users(User_ID) ON DELETE RESTRICT,
  FOREIGN KEY (Category_ID) REFERENCES complaint_categories(Category_ID) ON DELETE RESTRICT,
  FOREIGN KEY (Asset_ID) REFERENCES assets(Asset_ID) ON DELETE SET NULL
);

-- 5. Complaint Allocations Table (Supports Reassignment & Escalation History)
CREATE TABLE complaint_allocations (
  Allocation_ID INT AUTO_INCREMENT PRIMARY KEY,
  Complaint_ID INT NOT NULL,
  Allocated_Personnel_ID INT NOT NULL,
  Allocated_Team VARCHAR(100) NOT NULL,
  Support_Level ENUM('Level 1', 'Level 2', 'Level 3') NOT NULL DEFAULT 'Level 1',
  Allocation_Date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Allocation_Remarks TEXT,
  Escalation_Reason TEXT,
  FOREIGN KEY (Complaint_ID) REFERENCES complaints(Complaint_ID) ON DELETE CASCADE,
  FOREIGN KEY (Allocated_Personnel_ID) REFERENCES users(User_ID) ON DELETE RESTRICT
);

-- 6. Complaint Progress Table (Audit Trail of Status Changes)
CREATE TABLE complaint_progress (
  Progress_ID INT AUTO_INCREMENT PRIMARY KEY,
  Complaint_ID INT NOT NULL,
  Status VARCHAR(50) NOT NULL,
  Updated_By INT NOT NULL,
  Updated_Date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Update_Details TEXT NOT NULL,
  FOREIGN KEY (Complaint_ID) REFERENCES complaints(Complaint_ID) ON DELETE CASCADE,
  FOREIGN KEY (Updated_By) REFERENCES users(User_ID) ON DELETE RESTRICT
);

-- 7. Complaint Feedback Table (User Verification & Comments)
CREATE TABLE complaint_feedback (
  Feedback_ID INT AUTO_INCREMENT PRIMARY KEY,
  Complaint_ID INT NOT NULL,
  User_ID INT NOT NULL,
  Is_Resolved_Confirmed BOOLEAN DEFAULT FALSE,
  Feedback_Details TEXT NOT NULL,
  Feedback_Date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (Complaint_ID) REFERENCES complaints(Complaint_ID) ON DELETE CASCADE,
  FOREIGN KEY (User_ID) REFERENCES users(User_ID) ON DELETE RESTRICT
);

-- 8. Complaint Resolutions Table
CREATE TABLE complaint_resolutions (
  Resolution_ID INT AUTO_INCREMENT PRIMARY KEY,
  Complaint_ID INT NOT NULL,
  Troubleshooting_Actions TEXT NOT NULL,
  Troubleshooting_Method TEXT NOT NULL,
  Resolution_Details TEXT NOT NULL,
  Resolved_By INT NOT NULL,
  Completion_Date DATE NOT NULL,
  Completion_Time TIME NOT NULL,
  Remarks TEXT,
  Equipment_Replacement_Details TEXT,
  Record_Date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (Complaint_ID) REFERENCES complaints(Complaint_ID) ON DELETE CASCADE,
  FOREIGN KEY (Resolved_By) REFERENCES users(User_ID) ON DELETE RESTRICT
);

-- 9. Complaint Monitoring Table (Notifications & SLA Tracking)
CREATE TABLE complaint_monitoring (
  Monitoring_ID INT AUTO_INCREMENT PRIMARY KEY,
  Complaint_ID INT NOT NULL,
  Recipient_ID INT NOT NULL,
  Notification_Type VARCHAR(100) NOT NULL,
  Notification_Details TEXT,
  Notification_Date DATE NOT NULL,
  Notification_Time TIME NOT NULL,
  Notification_Status ENUM('Unread', 'Read') NOT NULL DEFAULT 'Unread',
  SLA_Category VARCHAR(50) NOT NULL,
  Severity_Level VARCHAR(50) NOT NULL,
  Response_Time_Target INT NOT NULL COMMENT 'Target in minutes',
  Resolution_Time_Target INT NOT NULL COMMENT 'Target in minutes',
  Actual_Response_Time INT NULL,
  Actual_Resolution_Time INT NULL,
  Deadline DATETIME NOT NULL,
  SLA_Status ENUM('Within SLA', 'At Risk', 'Overdue', 'Met') NOT NULL DEFAULT 'Within SLA',
  Alert_Status ENUM('None', 'Triggered', 'Acknowledged') NOT NULL DEFAULT 'None',
  FOREIGN KEY (Complaint_ID) REFERENCES complaints(Complaint_ID) ON DELETE CASCADE,
  FOREIGN KEY (Recipient_ID) REFERENCES users(User_ID) ON DELETE RESTRICT
);
```