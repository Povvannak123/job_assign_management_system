<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        // Admin credentials can be overridden via environment variables:
        //   ADMIN_STAFF_ID  — the value used to log in  (default: admin)
        //   ADMIN_PASSWORD  — the admin password        (default: qwer@2026)
        $adminStaffId = env('ADMIN_STAFF_ID', 'admin');
        $adminPassword = env('ADMIN_PASSWORD', 'qwer@2026');

        $admin = User::where('email', 'admin@jobassign.com')->first()
            ?? User::where('role', 'admin')->orderBy('id')->first();

        $adminData = [
            'staff_id'  => $adminStaffId,
            'name'      => 'Admin User',
            'email'     => 'admin@jobassign.com',
            'password'  => Hash::make($adminPassword),
            'role'      => 'admin',
            'is_active' => true,
        ];

        if ($admin) {
            $admin->fill($adminData);
            $admin->save();
        } else {
            User::create($adminData);
        }

        $staffMembers = [
            ['name' => 'Alice Johnson',  'email' => 'staff1@jobassign.com',  'staff_id' => '00002'],
            ['name' => 'Bob Smith',      'email' => 'staff2@jobassign.com',  'staff_id' => '00003'],
            ['name' => 'Carol White',    'email' => 'staff3@jobassign.com',  'staff_id' => '00004'],
            ['name' => 'David Brown',    'email' => 'staff4@jobassign.com',  'staff_id' => '00005'],
            ['name' => 'Eva Martinez',   'email' => 'staff5@jobassign.com',  'staff_id' => '00006'],
            ['name' => 'Staff Member',   'email' => 'staff03593@jobassign.com', 'staff_id' => '03593'],
        ];

        // Sample staff are created only on a fresh database.
        // Someone the admin has deleted must not come back the next time the server starts.
        if (!User::where('role', 'staff')->exists()) {
            foreach ($staffMembers as $staff) {
                User::firstOrCreate(
                    ['staff_id' => $staff['staff_id']],
                    [
                        'name'      => $staff['name'],
                        'email'     => $staff['email'],
                        'password'  => Hash::make($staff['staff_id']),
                        'role'      => 'staff',
                        'is_active' => true,
                    ]
                );
            }
        }
    }
}
