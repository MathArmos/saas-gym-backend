/**
 * Access Control Integration Layer
 *
 * This module provides a generic abstraction for access control devices.
 * It allows the system to work with different vendors (Tupã, Henry, etc.)
 * without coupling the domain layer to specific implementations.
 */

export * from './types';
export * from './IAccessControlDevice';
