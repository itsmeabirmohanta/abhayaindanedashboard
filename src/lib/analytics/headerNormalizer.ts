// Header normalizer for fuzzy matching Excel column names
// Maps various header formats to canonical lowercase_with_underscores column names

export class HeaderNormalizer {
  // Mapping from canonical lowercase DB column names to possible Excel header variations
  private static readonly CANONICAL_MAPPINGS: Record<string, string[]> = {
    // Sales mappings
    'sale_id': ['sale_id', 'saleid', 'id', 'sale...', '...id', 'txn_id', 'transaction_id'],
    'date': ['date', 'sale_date', 'transaction_date', '...ate', 'sale_date', 'txn_date'],
    'consumer_id_masked': ['consumer_id', 'consumerid', 'customer_id', 'consumer...', '...masked', 'cust_id', 'consumer_id_masked'],
    'cylinder_type': ['cylinder_type', 'cylindertype', 'cylinder', 'cylind...', 'type', 'cyl_type'],
    'quantity': ['quantity', 'qty', 'quan...', 'amount_qty'],
    'sale_amount': ['sale_amount', 'amount', 'total', '...ale_amount', 'price', 'value'],
    'payment_mode': ['payment_mode', 'payment', 'mode', 'pay...', 'method'],
    'distributor_id_masked': ['distributor_id', 'distributorid', 'distributor...', 'dist...masked', 'distributor_id_masked'],
    'agent_id_masked': ['agent_id', 'agentid', 'agent...', 'ag...masked', 'agent_id_masked'],
    
    // Delivery mappings
    'delivery_id': ['delivery_id', 'deliveryid', 'delivery...', '...id', 'del_id'],
    'booking_date': ['booking_date', 'book_date', 'book...', 'order_date', 'booked_at'],
    'delivery_date': ['delivery_date', 'deliv_date', 'deliv...', 'completed_date', 'delivered_at'],
    'status': ['status', 'delivery_status'],
    'otp_verified': ['otp_verified', 'otp', 'otp...', 'verified', 'otp_check', 'otp*'],
    'location': ['location', 'address', 'delivery_location', 'loc...', 'area', 'locality'],
    'delivery_agent_id_masked': ['delivery_agent', 'delivery_agent_id', 'deliv_agent...', 'agent...masked', 'delivery_agent_id_masked'],
    'delivery_route_id': ['route_id', 'route', 'delivery_route', 'route...', 'deliv_route'],
    'feedback_rating': ['rating', 'feedback', 'feedback_rating', 'rating...', 'score'],
    'consumer_id_masked': ['consumer_id_masked', 'consumer_id', 'customer_id'],
    
    // Inventory mappings
    'date': ['date', 'inv_date'],
    'batch_id': ['batch_id', 'batchid', 'batch...', 'lot_id'],
    'cylinder_type': ['cylinder_type', 'cylindertype', 'cylinder', 'cylind...', 'type', 'cyl_type'],
    'initial_qty': ['initial_qty', 'initial_quantity', 'start_qty', 'init...', 'opening'],
    'received': ['received', 'received_qty', 'incoming', 'rec...', 'inflow'],
    'issued': ['issued', 'issued_qty', 'outgoing', 'iss...', 'dispatched', 'outflow'],
    'available': ['available', 'available_qty', 'current', 'avail...', 'closing'],
    'safety_rechecked': ['safety_rechecked', 'safety_check', 'rechecked', 'safety...'],
    'agent_id_masked': ['agent_id_masked', 'agent_id', 'agentid'],
    
    // Complaint mappings
    'complaint_id': ['complaint_id', 'complaintid', 'complaint...', 'ticket_id'],
    'consumer_id_masked': ['consumer_id_masked', 'consumer_id', 'customer_id'],
    'date_received': ['date_received', 'received_date', 'complaint_date', 'date...', 'received_at'],
    'complaint_type': ['complaint_type', 'type', 'category', 'complaint...'],
    'description': ['description', 'details', 'desc...', 'issue'],
    'status': ['status', 'complaint_status'],
    'resolution_date': ['resolution_date', 'resolved_date', 'closed_date', 'resolution...', 'resolved_at'],
    'handling_agent_id_masked': ['handling_agent', 'agent_id', 'handler', 'handling...', 'handling_agent_id_masked'],
    'feedback': ['feedback', 'resolution_feedback', 'comments', 'feed...', 'remarks'],
    
    // Staff mappings
    'staff_id_masked': ['staff_id', 'staffid', 'employee_id', 'staff...', 'emp...masked', 'id', 'staff', 'employee', 'emp_id', 'staff_id_masked', 'employee_id_masked', 'ff_id_mas'],
    'name': ['name', 'full_name', 'employee_name', 'staff_name', 'staffname', 'emp_name'],
    'role': ['role', 'position', 'designation', 'job_title', 'title', 'job_role', 'department'],
    'date_joined': ['date_joined', 'join_date', 'start_date', 'hired_date', 'joining_date', 'employment_date', 'date_of_joining', 'doj', 'date_joine'],
    'phone_masked': ['phone', 'phone_number', 'mobile', 'phone...', 'contact', 'mobile_number', 'phone_masked', 'contact_number', 'tel', 'telephone', 'one_mas'],
    'aadhaar_masked': ['aadhaar', 'aadhar', 'aadhaar_number', 'aadhaar...', 'aadhaar_masked', 'aadhar_number', 'uid', 'uidai', 'skdhaar_mas'],
    'email_masked': ['email', 'email_address', 'email...', 'mail', 'email_masked', 'e_mail', 'mail_id'],
    'active': ['active', 'is_active'],
    
    // Driver mappings
    'driver_id_masked': ['driver_id', 'driverid', 'driver...', 'driv...masked', 'driver_id_masked'],
    'name': ['name', 'driver_name'],
    'license_no_masked': ['license_no', 'license_number', 'license...', 'lic...masked', 'license_no_masked', 'dl_no'],
    'vehicle_no': ['vehicle_no', 'vehicle_number', 'vehicle...', 'reg_no', 'truck_no'],
    'phone_masked': ['phone_masked', 'phone', 'phone_number', 'mobile', 'contact'],
    'date_joined': ['date_joined', 'joined_on', 'join_date', 'start_date'],
    'active': ['active', 'is_active']
  };

  static normalizeHeaders(headers: string[]): string[] {
    return headers.map(header => this.normalizeHeader(header));
  }

  static normalizeHeader(header: string): string {
    const cleanHeader = header.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    
    // Direct match
    for (const [canonical, variations] of Object.entries(this.CANONICAL_MAPPINGS)) {
      if (variations.some(variation => {
        const cleanVariation = variation.toLowerCase().replace(/[^a-z0-9_]/g, '');
        return cleanVariation === cleanHeader || 
               this.fuzzyMatch(variation.toLowerCase(), cleanHeader);
      })) {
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

    // Return original lowercase if no match found
    return cleanHeader;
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

    // Handle wildcard patterns like "otp*"
    if (pattern.includes('*')) {
      const prefix = pattern.replace('*', '');
      return text.startsWith(prefix);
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
