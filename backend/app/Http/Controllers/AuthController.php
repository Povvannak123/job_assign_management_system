<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ]);

        $input = trim($request->username);

        // Match staff_id with or without leading zeros (e.g. 03593 ↔ 3593)
        $user = User::where(function ($q) use ($input) {
            $q->where('staff_id', $input);

            if (ctype_digit($input)) {
                $unpadded = ltrim($input, '0') ?: '0';
                $padded5  = str_pad($unpadded, 5, '0', STR_PAD_LEFT);

                $q->orWhere('staff_id', $unpadded)
                  ->orWhere('staff_id', $padded5);
            }
        })->first();

        // Fall back to database id for backward compatibility
        if (!$user && ctype_digit($input)) {
            $userId = (int) ltrim($input, '0');
            $user = $userId > 0 ? User::find($userId) : null;
        }

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid credentials.',
            ], 401);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Your account has been deactivated. Please contact admin.',
            ], 403);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'success' => true,
            'token'   => $token,
            'user'    => [
                'id'         => $user->id,
                'name'       => $user->name,
                'email'      => $user->email,
                'role'       => $user->role->value,
                'position'   => $user->position,
                'avatar'     => $user->avatar,
                'avatar_url' => $user->avatar_url,
            ],
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully.',
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'success' => true,
            'data'    => [
                'id'           => $user->id,
                'name'         => $user->name,
                'email'        => $user->email,
                'role'         => $user->role->value,
                'position'     => $user->position,
                'avatar'       => $user->avatar,
                'avatar_url'   => $user->avatar_url,
                'is_active'    => $user->is_active,
                'phone_number' => $user->phone_number,
                'shift'        => $user->shift,
                'store_name'   => $user->store_name,
                'location_row' => $user->location_row,
                'day_off'      => $user->day_off,
            ],
        ]);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $request->validate([
            'name'         => 'sometimes|string|max:50',
            'email'        => 'sometimes|email|unique:users,email,' . $user->id,
            'phone_number' => 'nullable|string|max:20',
            'password'     => 'nullable|string|min:6',
            'avatar'       => 'nullable|image|max:4096',
            'remove_avatar'=> 'nullable|string',
        ]);

        $data = $request->only(['name', 'email', 'phone_number']);

        if ($request->filled('password')) {
            $data['password'] = Hash::make($request->password);
        }

        if ($request->hasFile('avatar')) {
            if ($user->avatar) Storage::disk('public')->delete($user->avatar);
            $data['avatar'] = $request->file('avatar')->store('avatars', 'public');
        } elseif ($request->input('remove_avatar') === '1') {
            if ($user->avatar) Storage::disk('public')->delete($user->avatar);
            $data['avatar'] = null;
        }

        $user->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'data'    => $user->fresh(),
        ]);
    }
}
