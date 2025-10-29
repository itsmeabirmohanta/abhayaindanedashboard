// Header normalizer for fuzzy matching Excel column names
export class HeaderNormalizer {
  private static readonly CANONICAL_MAPPINGS: Record<string, string[]> = {
    // Sales mappings
    'Sale_ID': ['sale_id', 'saleid', 'id', 'sale...', '...id'],
    'Date': ['date', 'sale_date', 'transaction_date', '...ate'],
    'Consumer_ID_Masked': ['consumer_id', 'consumerid', 'customer_id', 'consumer...', '...masked'],
    'Cylinder_Type': ['cylinder_type', 'cylindertype', 'cylinder', 'cylind...', 'type'],
    'Quantity': ['quantity', 'qty', 'quan...', 'amount_qty'],
    'Sale_Amount': ['sale_amount', 'amount', 'total', '...ale_amount', 'price'],
    'Payment_Mode': ['payment_mode', 'payment', 'mode', 'pay...', 'method'],
    'Distributor_ID_Masked': ['distributor_id', 'distributorid', 'distributor...', 'dist...masked'],
    'Agent_ID_Masked': ['agent_id', 'agentid', 'agent...', 'ag...masked'],
    
    // Delivery mappings
    'Delivery_ID': ['delivery_id', 'deliveryid', 'delivery...', '...id'],
    'Booking_Date': ['booking_date', 'book_date', 'book...', 'order_date'],
    'Delivery_Date': ['delivery_date', 'deliv_date', 'deliv...', 'completed_date'],
    'Status': ['status', 'delivery_status', 'state'],
    'OTP_Verified': ['otp_verified', 'otp', 'otp...', 'verified', 'otp_check'],
    'Location': ['location', 'address', 'delivery_location', 'loc...'],
    'Delivery_Agent_ID_Masked': ['delivery_agent', 'delivery_agent_id', 'deliv_agent...', 'agent...masked'],
    'Delivery_Route_ID': ['route_id', 'route', 'delivery_route', 'route...', 'deliv_route'],
    'Feedback_Rating': ['rating', 'feedback', 'feedback_rating', 'rating...', 'score'],
    
    // Inventory mappings
    'Batch_ID': ['batch_id', 'batchid', 'batch...', 'lot_id'],
    'Initial_Qty': ['initial_qty', 'initial_quantity', 'start_qty', 'init...'],
    'Received': ['received', 'received_qty', 'incoming', 'rec...'],
    'Issued': ['issued', 'issued_qty', 'outgoing', 'iss...'],
    'Available': ['available', 'available_qty', 'current', 'avail...'],
    'Safety_Rechecked': ['safety_rechecked', 'safety_check', 'rechecked', 'safety...'],
    
    // Complaint mappings
    'Complaint_ID': ['complaint_id', 'complaintid', 'complaint...', 'ticket_id'],
    'Date_Received': ['date_received', 'received_date', 'complaint_date', 'date...'],
    'Complaint_Type': ['complaint_type', 'type', 'category', 'complaint...'],
    'Description': ['description', 'details', 'desc...', 'issue'],
    'Resolution_Date': ['resolution_date', 'resolved_date', 'closed_date', 'resolution...'],
    'Handling_Agent_ID_Masked': ['handling_agent', 'agent_id', 'handler', 'handling...'],
    'Feedback': ['feedback', 'resolution_feedback', 'comments', 'feed...'],
    
    // Staff mappings
    'Staff_ID_Masked': ['staff_id', 'staffid', 'employee_id', 'staff...', 'emp...masked'],
    'Name': ['name', 'full_name', 'employee_name', 'staff_name'],
    'Role': ['role', 'position', 'designation', 'job_title'],
    'Date_Joined': ['date_joined', 'join_date', 'start_date', 'hired_date'],
    'Phone_Masked': ['phone', 'phone_number', 'mobile', 'phone...', 'contact'],
    'Aadhaar_Masked': ['aadhaar', 'aadhar', 'aadhaar_number', 'aadhaar...'],
    'Email_Masked': ['email', 'email_address', 'email...', 'mail'],
    
    // Driver mappings
    'Driver_ID_Masked': ['driver_id', 'driverid', 'driver...', 'driv...masked'],
    'License_No_Masked': ['license_no', 'license_number', 'license...', 'lic...masked'],
    'Vehicle_No': ['vehicle_no', 'vehicle_number', 'vehicle...', 'reg_no'],
  };

  static normalizeHeaders(headers: string[]): string[] {
    return headers.map(header => this.normalizeHeader(header));
  }

  static normalizeHeader(header: string): string {
    const cleanHeader = header.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    
    // Direct match
    for (const [canonical, variations] of Object.entries(this.CANONICAL_MAPPINGS)) {
      if (variations.some(variation => 
        variation.toLowerCase().replace(/[^a-z0-9_]/g, '') === cleanHeader ||
        this.fuzzyMatch(variation.toLowerCase(), cleanHeader)
      )) {
        return canonical;
      }
    }

    // Fuzzy matching for partial matches
    for (const [canonical, variations] of Object.entries(this.CANONICAL_MAPPINGS)) {
      for (const variation of variations) {
        if (this.fuzzyMatch(variation.toLowerCase(), cleanHeader)) {
          return canonical;
        }
      }
    }

    // Return original if no match found
    return header;
  }

  private static fuzzyMatch(pattern: string, text: string): boolean {
    // Handle ellipsis patterns like "cylind..." or "...amount"
    if (pattern.includes('...')) {
      const parts = pattern.split('...');
      if (parts.length === 2) {
        const [prefix, suffix] = parts;
        return (prefix === '' || text.startsWith(prefix)) && 
               (suffix === '' || text.endsWith(suffix));
      }
    }

    // Handle partial matches
    const cleanPattern = pattern.replace(/[^a-z0-9_]/g, '');
    return text.includes(cleanPattern) || cleanPattern.includes(text);
  }

  static validateSchema(headers: string[], expectedSchema: string[]): {
    matches: string[];
    missing: string[];
    extra: string[];
  } {
    const normalizedHeaders = this.normalizeHeaders(headers);
    const matches = normalizedHeaders.filter(h => expectedSchema.includes(h));
    const missing = expectedSchema.filter(h => !normalizedHeaders.includes(h));
    const extra = normalizedHeaders.filter(h => !expectedSchema.includes(h));

    return { matches, missing, extra };
  }
}
