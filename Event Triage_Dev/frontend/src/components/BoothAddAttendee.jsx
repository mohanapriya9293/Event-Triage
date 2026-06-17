import React, { useState } from 'react';
import axios from 'axios';
import { Form, Input, Button, Modal, message } from 'antd';
import { getBoothName } from '../data/boothEnum'; // Import your booth name helper

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';

const BoothAddAttendee = ({ onSuccess, visible, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const boothId = localStorage.getItem('boothId');
  const staffName = localStorage.getItem('staffName');

  // Get booth name using your helper
  const boothName = getBoothName(boothId);

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('boothToken');
      // Build booth object
      const boothObj = { id: boothId, name: boothName };
      // 1. Add attendee with booth, entryType, and result
      const attendeeRes = await axios.post(`${API_BASE}/api/attendees`, {
        ...values,
        role: 'Other',
        booth: boothId,
        staff: staffName,
        entryType: 'direct',
        result: {
          booths: [boothObj],
          primaryBooth: boothId,
          message: "Based on your operations profile and selected interests, we recommend …",
          meta: { updatedAt: new Date().toISOString() }
        }
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Get uniqueId from response
      const uniqueId =
        attendeeRes.data.data?.uniqueId ||
        attendeeRes.data.uniqueId ||
        (attendeeRes.data.data && attendeeRes.data.data._id);

      // 2. Add visit for this attendee
      if (uniqueId) {
        await axios.post(`${API_BASE}/api/attendees/${uniqueId}/visit`, {
          booth: boothId,
          staff: staffName
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }

      message.success('Attendee added!');
      form.resetFields();
      setLoading(false);
      if (onSuccess) onSuccess();
      if (onClose) onClose();
    } catch (err) {
      setLoading(false);
      message.error('Failed to add attendee');
    }
  };

  return (
    <Modal
      title="Add Attendee"
      open={visible}
      onCancel={onClose}
      footer={null}
    >
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item name="name" label="Name" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="company" label="Company">
          <Input />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={loading} style={{ width: '100%' }}>
          Add
        </Button>
      </Form>
    </Modal>
  );
};

export default BoothAddAttendee;