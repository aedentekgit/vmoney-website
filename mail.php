<?php
/**
 * V Money Gold - Website Enquiry & Valuation Handler
 * Endpoint: /mail.php
 *
 * Handles customer valuation inquiries from all website forms.
 * Supports both modern AJAX JSON requests and standard HTML form POSTs.
 * Works out-of-the-box with native PHP mail(), and includes built-in
 * zero-dependency SMTP support (Hostinger, Gmail, cPanel, etc.).
 */

// =============================================================================
// 1. CONFIGURATION
// =============================================================================

// Destination email where customer inquiries should be delivered:
define('TO_EMAIL', 'vmoneygoldcompanymdu@gmail.com');

// Sender information (matching your authenticated Hostinger mailbox)
define('FROM_EMAIL', 'contact@vmoneygold.com');
define('FROM_NAME',  'V Money Gold Website');

// -----------------------------------------------------------------------------
// SMTP Settings (Hostinger Authenticated SMTP - 100% Inbox Delivery)
// -----------------------------------------------------------------------------
define('USE_SMTP', true);
define('SMTP_HOST', 'smtp.hostinger.com'); // Hostinger SMTP server
define('SMTP_PORT', 465);                  // 465 for SSL
define('SMTP_SECURE', 'ssl');              // 'ssl' or 'tls'
define('SMTP_USER', 'contact@vmoneygold.com');
define('SMTP_PASS', 'Aedentek@123#');

// Website URL (automatically detects temporary domain or live domain)
$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https://' : 'http://';
$currentHost = $_SERVER['HTTP_HOST'] ?? 'vmoneygold.com';
define('SITE_URL', $protocol . $currentHost);
define('SITE_NAME', 'V Money Gold');

// =============================================================================
// 2. HELPER FUNCTIONS
// =============================================================================

function is_ajax_request() {
    $accept = $_SERVER['HTTP_ACCEPT'] ?? '';
    $requestedWith = $_SERVER['HTTP_X_REQUESTED_WITH'] ?? '';
    return (stripos($accept, 'application/json') !== false) || (strtolower($requestedWith) === 'xmlhttprequest');
}

function send_json_response($success, $message, $extra = []) {
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode(array_merge([
        'success' => $success,
        'message' => $message
    ], $extra));
    exit;
}

function sanitize_input($val) {
    if (is_null($val)) return '';
    return htmlspecialchars(trim((string)$val), ENT_QUOTES, 'UTF-8');
}

// Minimal socket-based SMTP client with fallback from 465 (SSL) to 587 (TLS)
function send_via_smtp($to, $subject, $html_body, $text_body, &$errorMsg = '') {
    $host = SMTP_HOST;
    $user = SMTP_USER;
    $pass = SMTP_PASS;
    $from = FROM_EMAIL;
    $fromName = FROM_NAME;

    $context = stream_context_create([
        'ssl' => [
            'verify_peer' => false,
            'verify_peer_name' => false,
            'allow_self_signed' => true
        ]
    ]);

    // Try primary port 465 (SSL), then 587 (TLS) if 465 is blocked by host firewall
    $attempts = [
        ['port' => 465, 'secure' => 'ssl'],
        ['port' => 587, 'secure' => 'tls']
    ];

    $lastErr = '';

    foreach ($attempts as $attempt) {
        $port = $attempt['port'];
        $secure = $attempt['secure'];
        $prefix = ($secure === 'ssl') ? 'ssl://' : 'tcp://';
        $remote = $prefix . $host . ':' . $port;

        $socket = @stream_socket_client($remote, $errno, $errstr, 10, STREAM_CLIENT_CONNECT, $context);
        if (!$socket) {
            $lastErr = "Port $port ($secure) connection failed: $errstr ($errno)";
            continue;
        }

        @stream_set_timeout($socket, 15);

        $readResponse = function() use ($socket) {
            $data = '';
            while (!feof($socket) && ($str = fgets($socket, 515)) !== false) {
                $data .= $str;
                if (strlen($str) >= 4 && substr($str, 3, 1) === ' ') break;
            }
            return $data;
        };

        $sendCommand = function($cmd, $expectedCode) use ($socket, $readResponse, &$errorMsg) {
            fputs($socket, $cmd . "\r\n");
            $res = $readResponse();
            $code = substr($res, 0, 3);
            if ($code != $expectedCode) {
                $errorMsg = "Command [$cmd] failed with response: $res";
                return false;
            }
            return true;
        };

        $initRes = $readResponse();
        if (substr($initRes, 0, 3) != '220') {
            $lastErr = "Greeting failed on port $port: $initRes";
            fclose($socket);
            continue;
        }

        $helloHost = !empty($_SERVER['HTTP_HOST']) ? preg_replace('/:[0-9]+$/', '', $_SERVER['HTTP_HOST']) : 'vmoneygold.com';
        if (empty($helloHost) || !preg_match('/^[a-zA-Z0-9.-]+$/', $helloHost)) {
            $helloHost = 'vmoneygold.com';
        }
        if (!$sendCommand("EHLO $helloHost", '250')) {
            $lastErr = $errorMsg;
            fclose($socket);
            continue;
        }

        if ($secure === 'tls') {
            if (!$sendCommand("STARTTLS", '220')) {
                $lastErr = $errorMsg;
                fclose($socket);
                continue;
            }
            if (!stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                $lastErr = "TLS encryption handshake failed on port 587.";
                fclose($socket);
                continue;
            }
            if (!$sendCommand("EHLO $helloHost", '250')) {
                $lastErr = $errorMsg;
                fclose($socket);
                continue;
            }
        }

        if (!empty($user) && !empty($pass)) {
            if (!$sendCommand("AUTH LOGIN", '334')) { $lastErr = $errorMsg; fclose($socket); continue; }
            if (!$sendCommand(base64_encode($user), '334')) { $lastErr = $errorMsg; fclose($socket); continue; }
            if (!$sendCommand(base64_encode($pass), '235')) { $lastErr = "Authentication failed: " . $errorMsg; fclose($socket); continue; }
        }

        if (!$sendCommand("MAIL FROM: <$from>", '250')) { $lastErr = $errorMsg; fclose($socket); continue; }
        if (!$sendCommand("RCPT TO: <$to>", '250')) { $lastErr = $errorMsg; fclose($socket); continue; }
        if (!$sendCommand("DATA", '354')) { $lastErr = $errorMsg; fclose($socket); continue; }

        $boundary = "==Multipart_Boundary_x" . md5(time()) . "x";

        $headers = [
            "MIME-Version: 1.0",
            "From: =?UTF-8?B?" . base64_encode($fromName) . "?= <$from>",
            "To: <$to>",
            "Date: " . date('r'),
            "Subject: =?UTF-8?B?" . base64_encode($subject) . "?=",
            "Content-Type: multipart/alternative; boundary=\"$boundary\"",
            "X-Mailer: VMG Website Lead Dispatcher"
        ];

        $emailData = implode("\r\n", $headers) . "\r\n\r\n";
        $emailData .= "--$boundary\r\n";
        $emailData .= "Content-Type: text/plain; charset=UTF-8\r\n";
        $emailData .= "Content-Transfer-Encoding: 8bit\r\n\r\n";
        $emailData .= $text_body . "\r\n\r\n";
        $emailData .= "--$boundary\r\n";
        $emailData .= "Content-Type: text/html; charset=UTF-8\r\n";
        $emailData .= "Content-Transfer-Encoding: 8bit\r\n\r\n";
        $emailData .= $html_body . "\r\n\r\n";
        $emailData .= "--$boundary--\r\n.";

        if (!$sendCommand($emailData, '250')) {
            $lastErr = $errorMsg;
            fclose($socket);
            continue;
        }

        $sendCommand("QUIT", '221');
        fclose($socket);
        return true;
    }

    $errorMsg = $lastErr;
    return false;
}

// Native PHP mail() fallback
function send_via_native_mail($to, $subject, $html_body, $text_body) {
    $boundary = "==Multipart_Boundary_x" . md5(time()) . "x";
    $from = FROM_EMAIL;
    $fromName = FROM_NAME;

    $headers = [];
    $headers[] = "MIME-Version: 1.0";
    $headers[] = "From: =?UTF-8?B?" . base64_encode($fromName) . "?= <$from>";
    $headers[] = "Reply-To: <$from>";
    $headers[] = "Content-Type: multipart/alternative; boundary=\"$boundary\"";
    $headers[] = "X-Mailer: PHP/" . phpversion();

    $body = "--$boundary\r\n" .
            "Content-Type: text/plain; charset=UTF-8\r\n" .
            "Content-Transfer-Encoding: 8bit\r\n\r\n" .
            $text_body . "\r\n\r\n" .
            "--$boundary\r\n" .
            "Content-Type: text/html; charset=UTF-8\r\n" .
            "Content-Transfer-Encoding: 8bit\r\n\r\n" .
            $html_body . "\r\n\r\n" .
            "--$boundary--";

    $encoded_subject = "=?UTF-8?B?" . base64_encode($subject) . "?=";
    return @mail($to, $encoded_subject, $body, implode("\r\n", $headers), "-f$from");
}

// =============================================================================
// 3. REQUEST HANDLING & VALIDATION
// =============================================================================

// Live Diagnostic Check: open /mail.php?test=1 in browser to test server & SMTP
if (isset($_GET['test'])) {
    header('Content-Type: text/plain; charset=UTF-8');
    echo "=== V MONEY GOLD - SERVER & SMTP DIAGNOSTIC ===\n\n";
    echo "Current Domain:  " . ($_SERVER['HTTP_HOST'] ?? 'Unknown') . "\n";
    echo "PHP Version:     " . phpversion() . "\n";
    echo "mail() Enabled:  " . (function_exists('mail') ? 'YES' : 'NO') . "\n";
    echo "OpenSSL Loaded:  " . (extension_loaded('openssl') ? 'YES' : 'NO') . "\n\n";

    echo "1. Checking Port 465 (Hostinger SSL)... ";
    $ctx = stream_context_create(['ssl' => ['verify_peer' => false, 'verify_peer_name' => false]]);
    $s465 = @stream_socket_client("ssl://smtp.hostinger.com:465", $e1, $m1, 5, STREAM_CLIENT_CONNECT, $ctx);
    if ($s465) {
        echo "SUCCESS (Port 465 is OPEN)\n";
        fclose($s465);
    } else {
        echo "BLOCKED / FAILED: $m1 ($e1)\n";
    }

    echo "2. Checking Port 587 (Hostinger TLS)... ";
    $s587 = @stream_socket_client("tcp://smtp.hostinger.com:587", $e2, $m2, 5);
    if ($s587) {
        echo "SUCCESS (Port 587 is OPEN)\n";
        fclose($s587);
    } else {
        echo "BLOCKED / FAILED: $m2 ($e2)\n";
    }

    echo "\n3. Testing full dispatch to " . TO_EMAIL . "...\n";
    $testErr = '';
    $testSent = send_via_smtp(TO_EMAIL, 'VMG System Test', '<h1>VMG System Test OK</h1>', 'VMG System Test OK', $testErr);
    if ($testSent) {
        echo "RESULT: SMTP SENT SUCCESSFULLY via Hostinger!\n";
    } else {
        echo "RESULT: SMTP FAILED -> " . $testErr . "\n";
        echo "Attempting fallback via Hostinger native mail()...\n";
        $nSent = send_via_native_mail(TO_EMAIL, 'VMG Native Test', '<h1>VMG Native Test OK</h1>', 'VMG Native Test OK');
        echo "Native mail result: " . ($nSent ? "SUCCESS" : "FAILED") . "\n";
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    if (is_ajax_request()) {
        send_json_response(false, 'Method not allowed. Only POST is accepted.');
    }
    header("Location: " . SITE_URL . "/");
    exit;
}

// Honeypot spam check (bots fill hidden fields)
$honeypot = $_POST['_gotcha'] ?? $_POST['website'] ?? $_POST['comment_field'] ?? '';
if (!empty($honeypot)) {
    // Silently succeed to fool bots without sending email
    if (is_ajax_request()) {
        send_json_response(true, 'Your request has been processed.');
    }
    header("Location: " . SITE_URL . "/");
    exit;
}

// Extract form data (supports both formatted and standard parameter names)
$fullName = sanitize_input($_POST['Full_Name'] ?? $_POST['Full Name'] ?? $_POST['name'] ?? $_POST['fullName'] ?? '');
$phone    = sanitize_input($_POST['Contact_Number'] ?? $_POST['Contact Number'] ?? $_POST['phone'] ?? $_POST['tel'] ?? '');
$service  = sanitize_input($_POST['Service_Required'] ?? $_POST['Service Required'] ?? $_POST['service'] ?? 'Sell Gold');
$grams    = sanitize_input($_POST['Weight_in_Grams'] ?? $_POST['Weight in Grams'] ?? $_POST['grams'] ?? '');
$district = sanitize_input($_POST['District'] ?? $_POST['city'] ?? '');
$consent  = sanitize_input($_POST['Consent'] ?? $_POST['agree'] ?? 'Yes');

// Basic validation
if (empty($fullName)) {
    if (is_ajax_request()) {
        send_json_response(false, 'Please provide your full name.');
    }
    die('Error: Please provide your full name.');
}

$digitsOnly = preg_replace('/[^\d]/', '', $phone);
if (strlen($digitsOnly) < 10) {
    if (is_ajax_request()) {
        send_json_response(false, 'Please provide a valid 10-digit contact number.');
    }
    die('Error: Please provide a valid 10-digit contact number.');
}

if (empty($district)) {
    if (is_ajax_request()) {
        send_json_response(false, 'Please select your district.');
    }
    die('Error: Please select your district.');
}

// =============================================================================
// 4. PREPARE EMAIL CONTENT
// =============================================================================

date_default_timezone_set('Asia/Kolkata');
$nowStr = date('d M Y, h:i A') . ' IST';
$clientIp = $_SERVER['REMOTE_ADDR'] ?? 'Unknown';
$userAgent = $_SERVER['HTTP_USER_AGENT'] ?? 'Unknown';

$cleanDigits = substr($digitsOnly, -10);
$waCustomerLink = "https://wa.me/91" . $cleanDigits;
$telCustomerLink = "tel:+91" . $cleanDigits;

$subject = "New Gold Valuation Lead: {$fullName} ({$service}" . (!empty($grams) ? " - {$grams}g" : "") . " - {$district})";

// Plain Text Version
$text_body = <<<TEXT
=== NEW LEAD NOTIFICATION - V MONEY GOLD ===

Customer Name:   {$fullName}
Phone Number:    +91 {$cleanDigits}
Service:         {$service}
Weight in Grams: {$grams} g
District:        {$district}
Consent Given:   {$consent}

Submitted On:    {$nowStr}
Visitor IP:      {$clientIp}
Direct Call:     +91 {$cleanDigits}
WhatsApp Chat:   {$waCustomerLink}

===========================================
TEXT;

$servicePillBg = '#FEF3C7';
$servicePillColor = '#92400E';
$servicePillBorder = '#FDE68A';
if (stripos($service, 'pledged') !== false) {
    $servicePillBg = '#EFF6FF';
    $servicePillColor = '#1D4ED8';
    $servicePillBorder = '#BFDBFE';
} elseif (stripos($service, 'silver') !== false) {
    $servicePillBg = '#F3F4F6';
    $servicePillColor = '#374151';
    $servicePillBorder = '#E5E7EB';
}

$displayGrams = !empty($grams) ? "{$grams} Grams" : "Not specified (Confirm on call)";

// Clean, Professional Executive Lead Template (100% Email-Client Safe)
$html_body = <<<HTML
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>{$subject}</title>
</head>
<body style="margin:0; padding:0; background-color:#F4F6F8; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; color:#1F2937;">
  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F4F6F8; padding:32px 12px;">
    <tr>
      <td align="center">
        <!-- Main Card -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px; background-color:#FFFFFF; border-radius:12px; border:1px solid #E5E7EB; box-shadow:0 4px 16px rgba(0,0,0,0.04); overflow:hidden;">
          
          <!-- Brand Header -->
          <tr>
            <td style="padding:24px 32px 20px; border-bottom:1px solid #F3F4F6; background-color:#FFFFFF;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td>
                    <div style="font-size:18px; font-weight:800; color:#013B1A; letter-spacing:0.5px; text-transform:uppercase;">
                      V MONEY <span style="color:#C59D4A;">GOLD</span>
                    </div>
                    <div style="font-size:11px; font-weight:600; color:#6B7280; text-transform:uppercase; letter-spacing:1px; margin-top:2px;">
                      Customer Valuation Desk &bull; Madurai
                    </div>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block; padding:5px 12px; background-color:#ECFDF5; border:1px solid #A7F3D0; color:#065F46; font-size:11px; font-weight:700; border-radius:20px; text-transform:uppercase; letter-spacing:0.5px;">
                      &#9679; New Lead
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:28px 32px 24px;">
              
              <!-- Customer Spotlight Card -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#FAFAFA; border:1px solid #E5E7EB; border-radius:10px; margin-bottom:24px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <div style="font-size:11px; font-weight:700; color:#9CA3AF; text-transform:uppercase; letter-spacing:1px; margin-bottom:6px;">
                      Customer Contact
                    </div>
                    <div style="font-size:22px; font-weight:800; color:#111827; margin-bottom:4px;">
                      {$fullName}
                    </div>
                    <div style="font-size:17px; font-weight:700; color:#013B1A; margin-bottom:18px;">
                      <a href="{$telCustomerLink}" style="color:#013B1A; text-decoration:none;">+91 {$cleanDigits}</a>
                    </div>

                    <!-- Action Buttons -->
                    <table border="0" cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td width="48%" align="center" style="background-color:#013B1A; border-radius:8px;">
                          <a href="{$telCustomerLink}" style="display:block; padding:12px 14px; font-size:13px; font-weight:700; color:#FFFFFF; text-decoration:none; text-align:center; border-radius:8px;">
                            &#128222; Call Customer
                          </a>
                        </td>
                        <td width="4%">&nbsp;</td>
                        <td width="48%" align="center" style="background-color:#25D366; border-radius:8px;">
                          <a href="{$waCustomerLink}" target="_blank" style="display:block; padding:12px 14px; font-size:13px; font-weight:700; color:#FFFFFF; text-decoration:none; text-align:center; border-radius:8px;">
                            &#128172; Chat on WhatsApp
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Details Grid Table -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #E5E7EB; border-radius:10px; border-collapse:collapse; overflow:hidden; margin-bottom:20px;">
                <tr style="border-bottom:1px solid #E5E7EB;">
                  <td style="padding:14px 18px; font-size:13px; font-weight:600; color:#6B7280; width:40%; background-color:#FAFAFA;">
                    Service Required
                  </td>
                  <td style="padding:14px 18px; font-size:14px; font-weight:700; color:#111827; background-color:#FFFFFF;">
                    <span style="display:inline-block; padding:3px 10px; background-color:{$servicePillBg}; color:{$servicePillColor}; border:1px solid {$servicePillBorder}; border-radius:14px; font-size:12px; font-weight:700;">
                      {$service}
                    </span>
                  </td>
                </tr>
                <tr style="border-bottom:1px solid #E5E7EB;">
                  <td style="padding:14px 18px; font-size:13px; font-weight:600; color:#6B7280; background-color:#FAFAFA;">
                    Estimated Weight
                  </td>
                  <td style="padding:14px 18px; font-size:14px; font-weight:700; color:#111827; background-color:#FFFFFF;">
                    {$displayGrams}
                  </td>
                </tr>
                <tr style="border-bottom:1px solid #E5E7EB;">
                  <td style="padding:14px 18px; font-size:13px; font-weight:600; color:#6B7280; background-color:#FAFAFA;">
                    District / Location
                  </td>
                  <td style="padding:14px 18px; font-size:14px; font-weight:700; color:#111827; background-color:#FFFFFF;">
                    &#128205; {$district}
                  </td>
                </tr>
                <tr style="border-bottom:1px solid #E5E7EB;">
                  <td style="padding:14px 18px; font-size:13px; font-weight:600; color:#6B7280; background-color:#FAFAFA;">
                    Submission Time
                  </td>
                  <td style="padding:14px 18px; font-size:13px; font-weight:500; color:#374151; background-color:#FFFFFF;">
                    &#128337; {$nowStr}
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 18px; font-size:13px; font-weight:600; color:#6B7280; background-color:#FAFAFA;">
                    Consent Status
                  </td>
                  <td style="padding:14px 18px; font-size:13px; font-weight:600; color:#059669; background-color:#FFFFFF;">
                    &#10003; Customer agreed to be contacted
                  </td>
                </tr>
              </table>

              <!-- Action Recommendation Note -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F0F9FF; border:1px solid #BAE6FD; border-radius:8px; padding:12px 16px;">
                <tr>
                  <td style="font-size:12px; color:#0369A1; line-height:1.5;">
                    <strong>&#128161; Follow-up Recommendation:</strong> Gold valuation inquiries convert highest when contacted within 10 minutes. Click the buttons above to call or chat.
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Clean Professional Footer -->
          <tr>
            <td style="padding:20px 32px; background-color:#FAFAFA; border-top:1px solid #E5E7EB; text-align:center;">
              <div style="font-size:12px; font-weight:600; color:#4B5563; margin-bottom:4px;">
                V Money Gold &bull; No. 15, Mela Pandiyan Agil Street, Madurai Main, Madurai 625001
              </div>
              <div style="font-size:11px; color:#9CA3AF;">
                Automated enquiry notification &bull; Direct Support: +91 84400 25004 &bull; IP: {$clientIp}
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;

// =============================================================================
// 5. DISPATCH EMAIL
// =============================================================================

$sent = false;
$smtpError = '';

if (USE_SMTP && !empty(SMTP_HOST) && !empty(SMTP_USER)) {
    $sent = send_via_smtp(TO_EMAIL, $subject, $html_body, $text_body, $smtpError);
    // If SMTP connection is blocked by host firewall on temporary preview domain, fallback to native mail
    if (!$sent) {
        $nativeSent = send_via_native_mail(TO_EMAIL, $subject, $html_body, $text_body);
        if ($nativeSent) {
            $sent = true;
        }
    }
} else {
    $sent = send_via_native_mail(TO_EMAIL, $subject, $html_body, $text_body);
}

// =============================================================================
// 6. OUTPUT RESPONSE
// =============================================================================

if (is_ajax_request()) {
    if ($sent) {
        send_json_response(true, 'Your valuation enquiry has been sent successfully.', [
            'name'     => $fullName,
            'phone'    => $phone,
            'service'  => $service,
            'district' => $district
        ]);
    } else {
        $errorMessage = 'Unable to send email right now.';
        if (!empty($smtpError)) {
            $errorMessage .= ' [' . $smtpError . ']';
        }
        send_json_response(false, $errorMessage, [
            'smtp_error' => $smtpError
        ]);
    }
}

// Fallback for non-AJAX browser form POST:
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Thank You - V Money Gold</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #0f1218; color: #f4ede2; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
    .box { background: #181d28; border: 1px solid rgba(212,175,55,0.4); border-radius: 16px; padding: 40px; max-width: 480px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,0.5); }
    .check { width: 56px; height: 56px; background: #d4af37; color: #111; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 28px; margin-bottom: 20px; font-weight: bold; }
    h1 { color: #d4af37; margin: 0 0 12px 0; font-size: 24px; }
    p { color: #c4ccd9; line-height: 1.6; margin: 0 0 24px 0; font-size: 15px; }
    .btn { display: inline-block; background: #d4af37; color: #111; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 700; }
  </style>
</head>
<body>
  <div class="box">
    <div class="check">✓</div>
    <h1>Thank You, <?php echo $fullName; ?>!</h1>
    <p>Your valuation request has been received. Our team will review today's live rate and call you back shortly.</p>
    <a href="<?php echo SITE_URL; ?>" class="btn">Return to Website</a>
  </div>
</body>
</html>

