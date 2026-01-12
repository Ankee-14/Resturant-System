import instance from '../instance';

export interface UserPrivilege {
    id: number;
    name: string;
    read: boolean;
    write: boolean;
    maintain: boolean;
}

export interface ApiResponse<T> {
    statusCode: number;
    statusMessage: string;
    data: T;
}

/**
 * Fetch user privileges by user ID
 * @param userId - The ID of the user
 * @returns Promise with user privileges
 */
export const getUserPrivileges = async (
    userId: number
): Promise<ApiResponse<UserPrivilege[]>> => {
    try {
        const response = await instance.get<ApiResponse<UserPrivilege[]>>(
            `/user/${userId}/privileges`
        );
        return response.data;
    } catch (error) {
        console.error('Error fetching user privileges:', error);
        throw error;
    }
};

/**
 * Update user privileges
 * @param userId - The ID of the user
 * @param privileges - Array of privilege assignments
 * @returns Promise with the API response
 */
export const updateUserPrivileges = async (
    userId: number,
    privileges: UserPrivilege[]
): Promise<ApiResponse<{ success: boolean; message: string }>> => {
    try {
        const response = await instance.put<ApiResponse<{ success: boolean; message: string }>>(
            `/user/${userId}/privileges`,
            {
                privileges: privileges.map(p => ({
                    id: p.id,
                    read: p.read,
                    write: p.write,
                    maintain: p.maintain
                }))
            }
        );
        return response.data;
    } catch (error) {
        console.error('Error updating user privileges:', error);
        throw error;
    }
};

/**
 * Get all available privileges
 * @returns Promise with list of all available privileges
 */
export const getAllPrivileges = async (): Promise<ApiResponse<UserPrivilege[]>> => {
    try {
        const response = await instance.get<ApiResponse<UserPrivilege[]>>(
            '/privileges'
        );
        return response.data;
    } catch (error) {
        console.error('Error fetching all privileges:', error);
        throw error;
    }
};
