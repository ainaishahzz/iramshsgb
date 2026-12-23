export type AccountType = 'USER' | 'IT_STAFF' | 'CONTRACTOR';

export type ContractCoverageStatus = 'Under Contract' | 'KKM Asset' | 'Out of Contract';

export type ComplaintStatus =
  | 'Open'
  | 'Assigned to Contractor'
  | 'In Progress'
  | 'In Monitoring'
  | 'Completed'
  | 'Closed'
  | 'Cancelled';

export type SupportLevel = 'Level 1' | 'Level 2' | 'Level 3';

export type NotificationStatus = 'Unread' | 'Read';

export type SlaStatus = 'Within SLA' | 'At Risk' | 'Overdue' | 'Met' | 'Pending Triage';

export type AlertStatus = 'None' | 'Triggered' | 'Acknowledged';

export type AccountStatus = 'Active' | 'Inactive';

export interface User {
  User_ID: number;
  Staff_ID?: string | null;
  Name: string;
  Department: string;
  Position_Grade: string;
  Contact_Number: string;
  Extension_Number: string | null;
  Work_Location: string;
  Login_ID: string;
  Account_Type: AccountType;
  Account_Status?: AccountStatus;
  Created_At: string;
}

export interface ComplaintCategory {
  Category_ID: number;
  Category_Name: string;
  Category_Description: string | null;
}

export interface Asset {
  Asset_ID: number;
  Asset_Type: string;
  Serial_Number: string;
  Asset_Code: string;
  Asset_Location: string;
  Device_ID: string | null;
  IP_Address: string | null;
  Contract_Coverage_Status: ContractCoverageStatus;
}

export interface Complaint {
  Complaint_ID: number;
  Reference_No: string;
  User_ID: number;
  Category_ID: number;
  Asset_ID: number | null;
  Complaint_Date: string;
  Application_Name: string | null;
  Other_Category_Detail?: string | null;
  Problem_Description: string;
  Complaint_Location: string;
  Current_Status: ComplaintStatus;
}

export interface ComplaintAllocation {
  Allocation_ID: number;
  Complaint_ID: number;
  Allocated_Personnel_ID: number;
  Allocated_Team: string;
  Support_Level: SupportLevel;
  Allocation_Date: string;
  Allocation_Remarks: string | null;
  Escalation_Reason: string | null;
}

export interface ComplaintProgress {
  Progress_ID: number;
  Complaint_ID: number;
  Status: ComplaintStatus | string;
  Updated_By: number;
  Updated_Date: string;
  Update_Details: string;
}

export interface ComplaintFeedback {
  Feedback_ID: number;
  Complaint_ID: number;
  User_ID: number;
  Is_Resolved_Confirmed: boolean;
  Feedback_Details: string;
  Feedback_Date: string;
}

export interface ComplaintResolution {
  Resolution_ID: number;
  Complaint_ID: number;
  Troubleshooting_Actions: string;
  Troubleshooting_Method: string;
  Resolution_Details: string;
  Resolved_By: number;
  Completion_Date: string;
  Completion_Time: string;
  Remarks: string | null;
  Equipment_Replacement_Details: string | null;
  Record_Date: string;
}

export interface ComplaintMonitoring {
  Monitoring_ID: number;
  Complaint_ID: number;
  Recipient_ID: number;
  Notification_Type: string;
  Notification_Details: string | null;
  Notification_Date: string;
  Notification_Time: string;
  Notification_Status: NotificationStatus;
  SLA_Category: string | null;
  Severity_Level: string | null;
  Response_Time_Target: number | null; // minutes
  Resolution_Time_Target: number | null; // minutes
  Actual_Response_Time: number | null;
  Actual_Resolution_Time: number | null;
  Deadline: string | null;
  SLA_Status: SlaStatus;
  Alert_Status: AlertStatus;
}

export interface IramsPrototypeState {
  users: User[];
  categories: ComplaintCategory[];
  assets: Asset[];
  complaints: Complaint[];
  allocations: ComplaintAllocation[];
  progress: ComplaintProgress[];
  feedback: ComplaintFeedback[];
  resolutions: ComplaintResolution[];
  monitoring: ComplaintMonitoring[];
}
